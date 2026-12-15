import { Component } from 'react'
import { ErrorState } from './States'

export class BatasError extends Component {
  state = { gagal: false }

  static getDerivedStateFromError() {
    return { gagal: true }
  }

  render() {
    if (this.state.gagal) {
      return <ErrorState pesan={this.props.pesan} cobaLagi={() => window.location.reload()} />
    }
    return this.props.children
  }
}
