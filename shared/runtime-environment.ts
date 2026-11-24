import path from "node:path";
import os from "node:os";
import { existsSync } from "node:fs";

export function workflowEnvironment(env: Record<string, string>, frontendDir: string, host: { home: string; exists: (file: string) => boolean } = { home: os.homedir(), exists: existsSync }): Record<string, string> {
  const sdk = path.join(host.home, "Library/Android/sdk");
  const java = ["/Applications/Android Studio.app/Contents/jbr/Contents/Home", "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home", "/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"].find(home => host.exists(path.join(home, "bin/java"))) || "";
  return { ...env, MELD_ANDROID_SDK: env.MELD_ANDROID_SDK || env.ANDROID_HOME || env.ANDROID_SDK_ROOT || (host.exists(sdk) ? sdk : ""), JAVA_HOME: env.JAVA_HOME || java, MELD_APK_DIR: env.MELD_APK_DIR || path.join(frontendDir, ".meld-cache/apks") };
}
