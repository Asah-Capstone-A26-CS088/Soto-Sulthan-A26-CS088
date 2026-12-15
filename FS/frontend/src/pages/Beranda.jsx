import { HalamanPeriode } from '../components/HalamanPeriode'
import { Laporan } from '../components/Laporan'

export default function Beranda() {
  return <HalamanPeriode>{(data, rentang) => <Laporan data={data} rentang={rentang} />}</HalamanPeriode>
}
