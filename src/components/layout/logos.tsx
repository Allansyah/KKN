import Image from "next/image"
import merek from "../../../public/asset/Asset 3.png"
import surabaya from "../../../public/asset/City_of_Surabaya_Logo.svg.webp"
import diktisaintek from "../../../public/asset/Primary_Horizontal-Logo.png"
import unitomo from "../../../public/asset/logo-unitomo-572-x-555.jpg"

export function Brand({ className = "h-10" }: { className?: string }) {
  return <Image src={merek} alt="UMKM Medokan Semampir, KKN Tematik 2026" className={`${className} w-auto`} priority />
}

/** Untuk latar terang. Berkas logo Unitomo tidak transparan, jadi dilebur dengan multiply. */
export function Partners() {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      <Image src={surabaya} alt="Pemerintah Kota Surabaya" className="h-14 w-auto" sizes="60px" />
      <Image src={unitomo} alt="Universitas Dr. Soetomo" className="h-14 w-auto mix-blend-multiply" sizes="60px" />
      <Image src={diktisaintek} alt="Diktisaintek Berdampak" className="h-11 w-auto" sizes="180px" />
    </div>
  )
}
