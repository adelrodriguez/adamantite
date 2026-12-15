import * as Data from "effect/Data"
import * as Effect from "effect/Effect"
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner"
import * as Sink from "effect/Sink"
import * as Stream from "effect/Stream"

const { Exited } = Data.taggedEnum<ChildProcessSpawner.ExitStatus>()

function toStream(text: string | undefined) {
  return text === undefined ? Stream.empty : Stream.succeed(new TextEncoder().encode(text))
}

export function makeProcessHandle(
  exitCode: number,
  output: { readonly stderr?: string; readonly stdout?: string }
) {
  const code = ChildProcessSpawner.ExitCode(exitCode)

  return ChildProcessSpawner.makeHandle({
    all: Stream.empty,
    exitCode: Effect.succeed(code),
    exitStatus: Effect.succeed(Exited({ code })),
    getInputFd: () => Sink.drain,
    getOutputFd: () => Stream.empty,
    isRunning: Effect.succeed(false),
    kill: () => Effect.void,
    pid: ChildProcessSpawner.ProcessId(1),
    stderr: toStream(output.stderr),
    stdin: Sink.drain,
    stdout: toStream(output.stdout),
    unref: Effect.succeed(Effect.void),
  })
}
