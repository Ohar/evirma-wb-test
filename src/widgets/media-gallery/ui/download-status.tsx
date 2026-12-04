import { Alert, LinearProgress, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import type { DownloadState } from '../model/download-state'

function ElapsedTime() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const started = Date.now()
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - started) / 1000))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  return <> · прошло {seconds} с</>
}

export function DownloadStatus({ state }: { state: DownloadState }) {
  if (state.kind === 'idle') return null
  if (state.kind === 'error') return <Alert severity="error" sx={{ mt: 2 }}>{state.message}</Alert>
  const { percent, status } = state.progress

  return (
    <>
      <LinearProgress
        variant={percent === null ? 'indeterminate' : 'determinate'}
        value={percent ?? undefined}
        sx={{ mt: 2, flexShrink: 0 }}
      />
      <Typography
        component="output"
        variant="body2"
        aria-live="polite"
        sx={{ mt: 1, flexShrink: 0 }}
      >
        {status}{state.kind === 'video' && <ElapsedTime />}
      </Typography>
    </>
  )
}
