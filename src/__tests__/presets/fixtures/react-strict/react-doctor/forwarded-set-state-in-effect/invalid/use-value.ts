import { useEffect, useState } from "react"

function assign(setter: (value: number) => void, value: number) {
  setter(value)
}

export function useValue(value: number) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    assign(setCurrent, value)
  }, [value])

  return current
}
