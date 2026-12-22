import NitroNfc
import NitroUIRuntime
import UIKit

final class SceneDelegate: NitroUISceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    // A tag with the app's universal link that launched the app.
    NfcUserActivity.handleLaunch(connectionOptions.userActivities)
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  override func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    // A tag with the app's universal link, read while the app was running.
    NfcUserActivity.handle(userActivity)
    super.scene(scene, continue: userActivity)
  }
}
