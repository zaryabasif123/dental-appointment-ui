import { useEffect, useRef } from 'react'

export function useLiveUpdates(enabled, onMessage) {
  const handlerRef = useRef(onMessage)

  useEffect(() => {
    handlerRef.current = onMessage
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!enabled || !token) return

    let socket = null
    let retryTimer = null
    let closedByUs = false

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
      socket = new WebSocket(`${protocol}://${window.location.host}/ws?token=${token}`)

      socket.onmessage = (event) => handlerRef.current(JSON.parse(event.data))

      socket.onclose = (event) => {
        if (!closedByUs && event.code !== 4001) {
          retryTimer = setTimeout(connect, 3000)
        }
      }
    }

    connect()

    return () => {
      closedByUs = true
      clearTimeout(retryTimer)
      socket.close()
    }
  }, [enabled])
}