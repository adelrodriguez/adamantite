import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as ChildProcess from "effect/process/ChildProcess"
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner"
import { makeProcessHandle } from "#__tests__/child-process.ts"

function makeFileListLayer(exitCode: number, stdout: string) {
  return Layer.succeed(ChildProcessSpawner.ChildProcessSpawner)(
    ChildProcessSpawner.make((command) => {
      if (!ChildProcess.isStandardCommand(command) || !command.args.includes("--debug=files")) {
        return Effect.die("Tests must not spawn a process other than the Oxlint file list")
      }

      return Effect.succeed(makeProcessHandle(exitCode, { stdout }))
    })
  )
}

export function makeOxlintFilesLayer(files: readonly string[] = []) {
  return makeFileListLayer(0, files.join("\n"))
}

export function makeOxlintLoadFailureLayer(output: string) {
  return makeFileListLayer(1, output)
}
