import { startTransition, type FormEvent } from 'react'

/**
 * React 19 resets a `<form action={fn}>` after every submission, which wipes
 * what the user typed when the server answers with a validation error.
 *
 * Use as `<form action={action} onSubmit={submitWithoutReset(action)}>`:
 * once hydrated, onSubmit cancels React's own dispatch (and its reset) and
 * runs the same action in a transition. `action` stays on the form so a
 * submission made before hydration still POSTs to the server action instead
 * of falling back to a GET that would put the fields (passwords!) in the URL.
 * Forms that should clear after success do so explicitly (a `key` bump).
 */
export function submitWithoutReset(dispatch: (payload: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const formData = new FormData(event.currentTarget, submitter ?? undefined)
    startTransition(() => dispatch(formData))
  }
}
