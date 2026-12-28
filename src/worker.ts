import { sample } from './sample.ts'
import { decode } from './model.ts'
self.onmessage = ({data}) => {
  const state = typeof data === 'string' && decode(data)
  if (state) self.postMessage(sample(state.s))
}
