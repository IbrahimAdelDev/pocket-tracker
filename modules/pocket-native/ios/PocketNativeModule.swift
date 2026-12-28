import ExpoModulesCore
import UIKit

private final class PickDelegate: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
  private var done: ((URL?) -> Void)?
  init(_ done: @escaping (URL?) -> Void) { self.done = done }
  private func finish(_ url: URL?) {
    done?(url)
    done = nil
  }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { finish(urls.first) }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(nil) }
  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish(nil) }
}

public class PocketNativeModule: Module {
  private var delegate: PickDelegate?

  public func definition() -> ModuleDefinition {
    Name("PocketNative")

    AsyncFunction("createBackup") { (name: String, text: String, promise: Promise) in
      guard let controller = self.appContext?.utilities?.currentViewController() else {
        throw Exception(name: "ERR_BACKUP", description: "No screen to show the file picker")
      }
      let file = FileManager.default.temporaryDirectory.appendingPathComponent(name)
      try Data(text.utf8).write(to: file, options: .atomic)
      let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
      let delegate = PickDelegate { [weak self] url in
        self?.delegate = nil
        guard let url else {
          promise.resolve(nil)
          return
        }
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        do {
          let mark = try url.bookmarkData()
          promise.resolve(["uri": mark.base64EncodedString(), "name": url.lastPathComponent])
        } catch {
          promise.reject("ERR_BACKUP", error.localizedDescription)
        }
      }
      self.delegate = delegate
      picker.delegate = delegate
      controller.present(picker, animated: true)
      picker.presentationController?.delegate = delegate
    }.runOnQueue(.main)

    AsyncFunction("writeBackup") { (uri: String, text: String) in
      guard let mark = Data(base64Encoded: uri) else {
        throw Exception(name: "ERR_BACKUP", description: "Bad bookmark")
      }
      var stale = false
      let url = try URL(resolvingBookmarkData: mark, bookmarkDataIsStale: &stale)
      let access = url.startAccessingSecurityScopedResource()
      defer { if access { url.stopAccessingSecurityScopedResource() } }
      var coordination: NSError?
      var failure: Error?
      NSFileCoordinator().coordinate(writingItemAt: url, options: .forReplacing, error: &coordination) { target in
        do { try Data(text.utf8).write(to: target) } catch { failure = error }
      }
      if let error = coordination ?? failure { throw error }
    }

    Function("releaseBackup") { (_: String) in }
  }
}
