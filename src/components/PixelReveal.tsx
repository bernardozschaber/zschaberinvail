import { Fragment, type ElementType } from "react";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  /** atraso inicial em ms */
  delay?: number;
  /** duração total da revelação em ms */
  duration?: number;
};

/**
 * Revela o texto caractere a caractere em ordem embaralhada, como pixels
 * acendendo. É só CSS: renderiza no servidor e respeita reduced-motion.
 */
export default function PixelReveal({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  duration = 700,
}: Props) {
  const chars = Array.from(text);
  const n = chars.length || 1;
  // permutação determinística (sem Math.random → sem divergência na hidratação)
  const order = (i: number) => ((i * 37 + 11) % n) / n;

  return (
    <Tag className={className} aria-label={text}>
      {text.split(" ").map((word, w, words) => {
        const offset = words
          .slice(0, w)
          .reduce((s, x) => s + Array.from(x).length + 1, 0);
        return (
          <Fragment key={w}>
            <span className="px-word" aria-hidden="true">
              {Array.from(word).map((c, i) => (
                <span
                  key={i}
                  className="px-char"
                  style={{
                    animationDelay: `${Math.round(delay + order(offset + i) * duration)}ms`,
                  }}
                >
                  {c}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        );
      })}
    </Tag>
  );
}
