import React from "react";
import Link from "next/link";

function renderInlineLinksAndEmphasis(text: string): React.ReactNode[] {
  // Mendukung **tebal** dan [label](/path) secara aman tanpa dangerouslySetInnerHTML
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#163d28]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\((\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <Link
          key={idx}
          href={linkMatch[2]}
          className="font-semibold text-[#c86d2d] underline decoration-[#c86d2d]/50 underline-offset-2 hover:text-[#163d28]"
        >
          {linkMatch[1]}
        </Link>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Merender konten teks CMS/blog menjadi heading semantik (h2/h3), daftar poin,
 * dan paragraf yang ramah SEO serta aman dari injeksi HTML.
 */
export function RichEditorialContent({ content }: { content: string }) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 text-sm md:text-base text-[#2f4b39] leading-relaxed">
      {blocks.map((block, index) => {
        if (block.startsWith("## ")) {
          return (
            <h2
              key={index}
              className="pt-3 text-lg md:text-xl font-bold tracking-tight text-[#163d28]"
            >
              {block.slice(3).trim()}
            </h2>
          );
        }

        if (block.startsWith("### ")) {
          return (
            <h3
              key={index}
              className="pt-2 text-base md:text-lg font-semibold text-[#163d28]"
            >
              {block.slice(4).trim()}
            </h3>
          );
        }

        const lines = block.split("\n").map((l) => l.trim());
        const isBulletList = lines.every((l) => l.startsWith("- "));
        if (isBulletList) {
          return (
            <ul
              key={index}
              className="list-disc pl-5 space-y-1.5 text-sm md:text-base text-[#2f4b39]"
            >
              {lines.map((line, i) => (
                <li key={i}>{renderInlineLinksAndEmphasis(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        const isOrderedList = lines.every((l) => /^\d+\.\s+/.test(l));
        if (isOrderedList) {
          return (
            <ol
              key={index}
              className="list-decimal pl-5 space-y-1.5 text-sm md:text-base text-[#2f4b39]"
            >
              {lines.map((line, i) => (
                <li key={i}>
                  {renderInlineLinksAndEmphasis(line.replace(/^\d+\.\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={index} className="whitespace-pre-line">
            {renderInlineLinksAndEmphasis(block)}
          </p>
        );
      })}
    </div>
  );
}
