import Image from "next/image";

/**
 * A decorative Hill Country photo behind a navy hero band. The navy wash on top keeps the
 * white, gold and pale-blue hero text at AA contrast over any part of the photo.
 * The parent <section> needs `relative isolate overflow-hidden`.
 */
export default function HeroPhoto({ src, position = "center" }: { src: string; position?: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        quality={70}
        className="object-cover"
        style={{ objectPosition: position }}
      />
      <div className="absolute inset-0" style={{ background: "rgba(10, 42, 102, 0.84)" }} />
    </div>
  );
}
