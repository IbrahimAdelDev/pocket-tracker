package expo.modules.pocketnative

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CREATE_CODE = 7341
private const val ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

class PocketNativeModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private var pending: Promise? = null
  private var text = ""

  override fun definition() = ModuleDefinition {
    Name("PocketNative")

    Function("setWidget") { json: String -> BudgetWidget.save(context, json) }

    AsyncFunction("createBackup") { name: String, content: String, promise: Promise ->
      if (pending != null) throw CodedException("A file picker is already open")
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType("application/json")
        .putExtra(Intent.EXTRA_TITLE, name)
        .addFlags(ACCESS or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
      appContext.throwingActivity.startActivityForResult(intent, CREATE_CODE)
      pending = promise
      text = content
    }

    OnActivityResult { _, (requestCode, resultCode, intent) ->
      if (requestCode != CREATE_CODE) return@OnActivityResult
      val promise = pending ?: return@OnActivityResult
      val content = text
      pending = null
      text = ""
      val uri = intent?.data
      if (resultCode != Activity.RESULT_OK || uri == null) {
        promise.resolve(null)
        return@OnActivityResult
      }
      Thread {
        try {
          context.contentResolver.takePersistableUriPermission(uri, ACCESS)
          write(uri, content)
          promise.resolve(mapOf("uri" to uri.toString(), "name" to nameOf(uri)))
        } catch (e: Exception) {
          promise.reject(CodedException("ERR_BACKUP", e.message ?: "Could not write the backup", e))
        }
      }.start()
    }

    AsyncFunction("writeBackup") { uri: String, content: String -> write(Uri.parse(uri), content) }

    Function("releaseBackup") { uri: String ->
      try {
        context.contentResolver.releasePersistableUriPermission(Uri.parse(uri), ACCESS)
      } catch (_: SecurityException) {
      }
    }
  }

  private fun write(uri: Uri, content: String) {
    val stream = context.contentResolver.openOutputStream(uri, "wt") ?: throw CodedException("Could not open the backup file")
    stream.use { it.write(content.toByteArray(Charsets.UTF_8)) }
  }

  private fun nameOf(uri: Uri): String =
    context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: ""
}
