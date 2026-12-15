import { useEffect, useState } from "react"

function assign(setter: (value: number) => void, value: number) {
  setter(value)
}

export function useValue(value: number) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      assign(setCurrent, value)
    }, 100)

    return () => {
      clearTimeout(timer)
    }
  }, [value])

  return current
}
