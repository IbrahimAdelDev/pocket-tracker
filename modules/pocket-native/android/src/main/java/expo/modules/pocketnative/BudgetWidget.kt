package expo.modules.pocketnative

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// The app stores one ready-made entry per coming day; the widget shows today's.
class BudgetWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = render(context)
    ids.forEach { manager.updateAppWidget(it, views) }
  }

  companion object {
    private const val PREFS = "pocket_widget"

    fun save(context: Context, json: String) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("days", json).apply()
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, BudgetWidget::class.java))
      if (ids.isNotEmpty()) manager.updateAppWidget(ids, render(context))
    }

    private fun today(context: Context): JSONObject? = try {
      val days = JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("days", "[]"))
      val now = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      val all = (0 until days.length()).map { days.getJSONObject(it) }
      all.firstOrNull { it.getString("date") == now }
    } catch (e: Exception) {
      null
    }

    private fun open(context: Context, code: Int, uri: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).setPackage(context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun render(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.pocket_widget)
      val day = today(context)
      views.setTextViewText(R.id.pocket_label, day?.optString("label") ?: "Pocket Tracker")
      views.setTextViewText(R.id.pocket_amount, day?.optString("amount") ?: "—")
      views.setTextViewText(R.id.pocket_sub, day?.optString("sub") ?: context.getString(R.string.pocket_widget_empty))
      val over = day?.optBoolean("over") ?: false
      val value = ((day?.optDouble("v", 0.0) ?: 0.0) * 1000).toInt()
      views.setProgressBar(R.id.pocket_bar, 1000, value, false)
      views.setProgressBar(R.id.pocket_bar_over, 1000, value, false)
      views.setViewVisibility(R.id.pocket_bar, if (over) View.GONE else View.VISIBLE)
      views.setViewVisibility(R.id.pocket_bar_over, if (over) View.VISIBLE else View.GONE)
      views.setOnClickPendingIntent(R.id.pocket_root, open(context, 1, "pockettracker://home"))
      views.setOnClickPendingIntent(R.id.pocket_add, open(context, 2, "pockettracker://add"))
      return views
    }
  }
}
