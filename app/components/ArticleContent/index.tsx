import type { ArticleDocument, ArticleMark, ArticleNode } from "~/types";
import parseArticleContent from "~/utils/parseArticleContent";

/** Darken author-supplied inline colors that would fail contrast on white. */
function readableInlineColor(color: string): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return color;

  let [r, g, b] = [0, 2, 4].map((index) => Number.parseInt(match[1].slice(index, index + 2), 16));
  const ratio = () => {
    const luminance = [r, g, b]
      .map((value) => {
        const channel = value / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      })
      .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
    return 1.05 / (luminance + 0.05);
  };

  let attempts = 0;
  while (ratio() < 4.5 && attempts++ < 20) {
    r = Math.floor(r * 0.9);
    g = Math.floor(g * 0.9);
    b = Math.floor(b * 0.9);
  }

  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

const MAX_RENDER_DEPTH = 20;

/** Only http(s), mailto and same-site references may become links. */
function safeHref(href: string | undefined): string | undefined {
  const value = href?.trim();
  if (!value || value.startsWith("//")) return undefined;
  if (value.startsWith("/") || value.startsWith("#") || value.startsWith("?")) return value;

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase();
  if (!scheme) return value;
  return scheme === "http" || scheme === "https" || scheme === "mailto" ? value : undefined;
}

/** Only http(s), raster data URIs and same-site references may become images. */
function safeImageSrc(src: string | undefined): string | undefined {
  const value = src?.trim();
  if (!value || value.startsWith("//")) return undefined;
  if (value.startsWith("/")) return value;
  if (/^data:image\/(png|jpeg|gif|webp|svg\+xml);/i.test(value)) return value;

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase();
  if (!scheme) return value;
  return scheme === "http" || scheme === "https" ? value : undefined;
}

function safeTarget(target: string | undefined): string | undefined {
  return target === "_blank" || target === "_self" || target === "_parent" || target === "_top"
    ? target
    : undefined;
}

export default function ArticleContent({
  content,
  contentJson,
  direction = "ltr",
}: {
  /** Pre-parsed document (preferred), with contentJson kept for compatibility. */
  content?: string | ArticleDocument | null;
  contentJson?: string;
  direction?: "ltr" | "rtl";
}) {
  const isRtl = direction === "rtl";

  /** Tiptap stores alignment in LTR terms; translate it for RTL content. */
  const resolveTextAlignClass = (value?: string | null): string => {
    const align =
      value === "left" || value === "right" || value === "center" || value === "justify"
        ? value
        : isRtl
          ? "right"
          : "left";
    const physical =
      isRtl && align === "left" ? "right" : !isRtl && align === "right" ? "left" : align;
    switch (physical) {
      case "right":
        return "text-right";
      case "center":
        return "text-center";
      case "justify":
        return "text-justify";
      default:
        return "text-left";
    }
  };

  const source = content ?? contentJson ?? "",
    doc = typeof source === "string" ? parseArticleContent(source) : source;

  if (doc?.type !== "doc" || !Array.isArray(doc.content)) {
    return (
      <div className="prose max-w-none" dir={direction}>
        {typeof source === "string" ? source : ""}
      </div>
    );
  }

  try {
    // The page already owns the h1; shift article headings to start at h2.
    const contentLevels = doc.content
      .filter((node) => node.type === "heading")
      .map((node) => node.attrs?.level ?? 1);
    const firstContentLevel = contentLevels.length ? Math.min(...contentLevels) : 1;

    const renderMarks = (text: string, marks: ArticleMark[] = []): React.ReactNode => {
      if (!marks || marks.length === 0) return text;

      let result: React.ReactNode = text;

      marks.forEach((mark, idx) => {
        const key = `mark-${idx}`;
        switch (mark.type) {
          case "bold":
            result = <strong key={key}>{result}</strong>;
            break;
          case "italic":
            result = <em key={key}>{result}</em>;
            break;
          case "underline":
            result = <u key={key}>{result}</u>;
            break;
          case "strike":
            result = <s key={key}>{result}</s>;
            break;
          case "code":
            result = (
              <code key={key} className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">
                {result}
              </code>
            );
            break;
          case "link": {
            const href = safeHref(mark.attrs?.href),
              target = safeTarget(mark.attrs?.target);
            result = (
              <a
                key={key}
                href={href}
                target={target}
                rel={target === "_blank" ? "noreferrer noopener" : undefined}
                className="text-side-2 hover:text-side-1 underline"
              >
                {result}
              </a>
            );
            break;
          }
          case "textStyle": {
            const style: React.CSSProperties = {};
            if (mark.attrs?.color) {
              style.color = readableInlineColor(mark.attrs.color);
            }
            if (mark.attrs?.fontSize) {
              style.fontSize = mark.attrs.fontSize;
            }
            result = (
              <span key={key} style={style}>
                {result}
              </span>
            );
            break;
          }
          case "highlight":
            result = (
              <mark
                key={key}
                style={{
                  backgroundColor: mark.attrs?.color || "#ffeb3b",
                }}
              >
                {result}
              </mark>
            );
            break;
        }
      });

      return result;
    };

    const renderNode = (node: ArticleNode, index: number, depth = 0): React.ReactNode => {
      if (depth > MAX_RENDER_DEPTH) return null;

      const key = `node-${index}`;

      switch (node.type) {
        case "paragraph": {
          return (
            <p
              key={key}
              className={`mb-4 text-gray-800 leading-relaxed ${resolveTextAlignClass(node.attrs?.textAlign)}`}
              dir={node.attrs?.dir ?? undefined}
            >
              {node.content?.map((c, i) => renderNode(c, i, depth + 1)) || <br />}
            </p>
          );
        }

        case "heading": {
          const level = Math.min(6, Math.max(2, (node.attrs?.level || 1) - firstContentLevel + 2)),
            Tag = `h${level}` as keyof React.JSX.IntrinsicElements,
            headingClasses = {
              h1: "text-3xl font-bold mb-6 mt-8 text-secondary",
              h2: "text-2xl font-bold mb-5 mt-6 text-secondary",
              h3: "text-xl font-bold mb-4 mt-5 text-secondary",
              h4: "text-base font-bold mb-3 mt-4 text-gray-800",
              h5: "text-sm font-bold mb-3 mt-3 text-gray-800",
              h6: "text-xs font-bold mb-2 mt-2 text-gray-800",
            };
          return (
            <Tag
              key={key}
              className={`${headingClasses[Tag as keyof typeof headingClasses] || ""} ${resolveTextAlignClass(node.attrs?.textAlign)}`}
              dir={node.attrs?.dir ?? undefined}
            >
              {node.content?.map((c, i) => renderNode(c, i, depth + 1))}
            </Tag>
          );
        }

        case "text":
          return renderMarks(node.text ?? "", node.marks);

        case "hardBreak":
          return <br key={key} />;

        case "bulletList":
          return (
            <ul key={key} className="list-disc ms-6 mb-4 space-y-1 text-gray-800">
              {node.content?.map((c, i) => renderNode(c, i, depth + 1))}
            </ul>
          );

        case "orderedList":
          return (
            <ol
              key={key}
              className="list-decimal ms-6 mb-4 space-y-1 text-gray-800"
              start={node.attrs?.start || 1}
            >
              {node.content?.map((c, i) => renderNode(c, i, depth + 1))}
            </ol>
          );

        case "listItem":
          return (
            <li key={key} className="mb-1">
              {node.content?.map((c, i) => renderNode(c, i, depth + 1))}
            </li>
          );

        case "blockquote":
          return (
            <blockquote
              key={key}
              className="border-s-4 border-side-2 ps-4 py-2 mb-4 italic text-gray-700 bg-gray-50"
            >
              {node.content?.map((c, i) => renderNode(c, i, depth + 1))}
            </blockquote>
          );

        case "codeBlock":
          return (
            <pre
              key={key}
              className="bg-gray-900 text-gray-100 p-4 rounded-lg mb-4 overflow-x-auto"
            >
              <code className="font-mono text-sm">
                {node.content?.map((c) => c.text).join("") || ""}
              </code>
            </pre>
          );

        case "horizontalRule":
          return <hr key={key} className="my-8 border-gray-300" />;

        case "image":
          return (
            <img
              key={key}
              src={safeImageSrc(node.attrs?.src)}
              alt={node.attrs?.alt || ""}
              title={node.attrs?.title}
              width={node.attrs?.width ?? 1600}
              height={node.attrs?.height ?? 900}
              className="max-w-full h-auto rounded-lg my-6"
              loading="lazy"
              decoding="async"
            />
          );

        default:
          return null;
      }
    };

    return (
      <div className="prose prose-lg max-w-none" dir={direction}>
        {doc.content.map((node, i) => renderNode(node, i))}
      </div>
    );
  } catch (e) {
    console.log(e);

    return (
      <div className="prose max-w-none" dir={direction}>
        {typeof source === "string" ? source : ""}
      </div>
    );
  }
}
