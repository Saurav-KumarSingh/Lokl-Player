const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = 'shortenAutolinkingPaths';

const GRADLE_SNIPPET = `
// Keep CMake autolinked build subdirectory paths under Windows' 260-char MAX_PATH limit.
def shortenAutolinkingPaths = {
    def cmakeFile = file("\${buildDir}/generated/autolinking/src/main/jni/Android-autolinking.cmake")
    if (!cmakeFile.exists()) return
    def text = cmakeFile.getText("UTF-8")
    def updated = text
        .replace("rngesturehandler_codegen_autolinked_build", "gh")
        .replace("safeareacontext_autolinked_build", "sac")
        .replace("rnscreens_autolinked_build", "rns")
        .replace("rnreanimated_autolinked_build", "rna")
        .replace("rnworklets_autolinked_build", "rnw")
    if (updated != text) {
        cmakeFile.write(updated, "UTF-8")
    }
}

tasks.matching { it.name == "generateAutolinkingNewArchitectureFiles" }.configureEach {
    doLast {
        shortenAutolinkingPaths()
    }
}

tasks.matching { it.name.startsWith("configureCMake") }.configureEach {
    doFirst {
        shortenAutolinkingPaths()
    }
}
`;

const STAGING_SNIPPET = `    externalNativeBuild {
        cmake {
            if (System.getProperty("os.name").toLowerCase().contains("windows")) {
                def rootDrive = rootDir.toPath().root.toString().replace("\\\\", "/")
                buildStagingDirectory = file("\${rootDrive}.cx")
            }
        }
    }`;

module.exports = function withWindowsShortPaths(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    if (!contents.includes('localeFilters') && contents.includes('ignoreAssetsPattern')) {
      contents = contents.replace(
        /(ignoreAssetsPattern\s+.*)/,
        `$1\n        localeFilters += ["en"]`
      );
    }

    if (!contents.includes('buildStagingDirectory') && contents.includes('androidResources {')) {
      contents = contents.replace(
        /(\s*androidResources\s*\{[\s\S]*?\n\s*\})/,
        `$1\n${STAGING_SNIPPET}`
      );
    }

    if (!contents.includes(MARKER)) {
      contents = `${contents.trimEnd()}\n${GRADLE_SNIPPET}`;
    }

    cfg.modResults.contents = contents;
    return cfg;
  });
};
