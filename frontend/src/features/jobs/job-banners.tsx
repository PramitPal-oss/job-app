import { GaugeIcon, InfoIcon, TriangleAlertIcon, WifiOffIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

type Props = {
  offline: boolean
  fetchFailed: boolean
  aiLimit: boolean
  searchLimit: boolean
  refreshError: string | null
  onRetry: () => void
}

/** Failures and limits never empty the list: saved jobs stay, with a banner above. */
export function JobBanners({ offline, fetchFailed, aiLimit, searchLimit, refreshError, onRetry }: Props) {
  return (
    <>
      {offline && (
        <Alert variant="info" role="status">
          <WifiOffIcon />
          <AlertTitle>You&apos;re offline</AlertTitle>
          <AlertDescription>Showing saved jobs. Refresh and Open job need a connection.</AlertDescription>
        </Alert>
      )}
      {fetchFailed && !offline && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>Couldn&apos;t fetch new jobs</AlertTitle>
          <AlertDescription>Showing saved jobs.</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </AlertAction>
        </Alert>
      )}
      {searchLimit && (
        <Alert variant="warning" role="status">
          <GaugeIcon />
          <AlertTitle>Job search limit reached for this month</AlertTitle>
          <AlertDescription>Refresh is paused until next month. Your saved jobs are still here.</AlertDescription>
        </Alert>
      )}
      {aiLimit && (
        <Alert variant="warning" role="status">
          <GaugeIcon />
          <AlertTitle>AI scoring limit reached for today</AlertTitle>
          <AlertDescription>New jobs show a Basic score from keyword matching. AI scores return tomorrow.</AlertDescription>
        </Alert>
      )}
      {refreshError && (
        <Alert variant="info" role="status">
          <InfoIcon />
          <AlertDescription>{refreshError}</AlertDescription>
        </Alert>
      )}
    </>
  )
}
