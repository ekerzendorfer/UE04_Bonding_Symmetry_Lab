import { Fragment } from 'react';

/**
 * Renders chemical/symmetry notation containing ASCII subscript tokens
 * such as σ_h, σ_v, σ_d, 1σ_g, 1π_u, T_d, O_h, D_∞h with real HTML <sub> tags.
 */
const SUB_TOKEN_REGEX = /_(∞h|∞|[hvgdun])/g;

export function ChemText({ text }: { text: string }) {
  const parts: Array<{ value: string; sub: boolean }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = SUB_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ value: text.slice(lastIndex, match.index), sub: false });
    }
    parts.push({ value: match[1], sub: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ value: text.slice(lastIndex), sub: false });
  }

  return (
    <>
      {parts.map((p, idx) =>
        p.sub ? <sub key={idx}>{p.value}</sub> : <Fragment key={idx}>{p.value}</Fragment>
      )}
    </>
  );
}
