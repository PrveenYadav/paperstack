import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { renderMarkdown } from "@/lib/markdown";
import { detectCodeLanguage } from "@/lib/codeLang";
import { parseSheetData } from "@/components/SheetEditor";
import { SlideViewer } from "@/components/SlideViewer";
import { NotionPageEditor } from "@/components/NotionPageEditor";
import CanvasEditor from "@/components/CanvasEditor";
import Link from "next/link";

export default async function PublicSharePage(
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;

  const doc = await prisma.document.findFirst({
    where: { shareId, isPublic: true },
    select: {
      title: true,
      description: true,
      type: true,
      content: true,
      pdfData: true,
      mediaUrl: true,
      updatedAt: true,
    },
  });

  if (!doc) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <header className="h-[60px] border-b border-[var(--line)] bg-[var(--panel)] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[10px] overflow-hidden shrink-0">
            <img
              src="/paperstack_icon.svg"
              alt="Paperstack"
              className="w-full h-full object-cover scale-125"
            />
          </div>
          <span className="font-bold text-sm tracking-tight">{doc.title}</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--panel2)] text-[var(--muted)]">
            {doc.type}
          </span>
        </div>

        <Link
          href="/"
          className="text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          Open Paperstack
        </Link>
      </header>

      <main className="flex-1 p-4 md:p-10">
        <div className="max-w-[900px] mx-auto">
          {doc.type === "HTML" ? (
            <div className="w-full h-[80vh] min-h-[540px] bg-white rounded-[18px] border border-[var(--line)] shadow-[var(--shadow)] overflow-hidden">
              <iframe
                title={doc.title}
                sandbox="allow-scripts allow-forms allow-modals allow-popups"
                srcDoc={doc.content || ""}
                className="w-full h-full border-0 bg-white"
              />
            </div>
          ) : doc.type === "PDF" ? (
            doc.pdfData ? (
              <div className="w-full h-[80vh] min-h-[540px] bg-[#525659] rounded-[18px] border border-[var(--line)] shadow-[var(--shadow)] overflow-hidden">
                <iframe
                  title={doc.title}
                  src={doc.pdfData}
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <div className="bg-[var(--panel)] border border-[var(--line)] rounded-[18px] p-10 text-center text-[var(--muted)]">
                No PDF attached to this document.
              </div>
            )
          ) : doc.type === "IMAGE" ? (
            <div className="bg-[var(--panel)] border border-[var(--line)] rounded-[18px] p-6 flex justify-center shadow-[var(--shadow)]">
              {doc.mediaUrl ? (
                <img
                  src={doc.mediaUrl}
                  alt={doc.title}
                  className="max-w-full max-h-[75vh] rounded-xl object-contain"
                />
              ) : (
                <span className="text-sm text-[var(--muted)]">No image</span>
              )}
            </div>
          ) : doc.type === "SHEET" ? (
            <div className="bg-[var(--panel)] border border-[var(--line)] rounded-[18px] overflow-auto shadow-[var(--shadow)]">
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {parseSheetData(doc.content).map((row, ri) => (
                    <tr
                      key={ri}
                      className={ri === 0 ? "bg-[var(--panel2)] font-bold" : ""}
                    >
                      {row.map((cell, ci) => (
                        <td key={ci} className="border border-[var(--line)] px-3 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : doc.type === "SLIDE" ? (
            <SlideViewer content={doc.content} />
          ) : doc.type === "PAGE" ? (
            <NotionPageEditor value={doc.content} readOnly />
          ) : doc.type === "CANVAS" ? (
            <div className="w-full h-[80vh] min-h-[540px] rounded-[18px] border border-[var(--line)] shadow-[var(--shadow)] overflow-hidden">
              <CanvasEditor value={doc.content} readOnly />
            </div>
          ) : (doc.type as string) === "CODE" ? (
            <article
              className="prose"
              dangerouslySetInnerHTML={{
                __html: renderMarkdown(
                  `\`\`\`${detectCodeLanguage(
                    doc.content || "",
                    doc.title || "",
                    doc.description || ""
                  )}\n${doc.content || ""}\n\`\`\``
                ),
              }}
            />
          ) : (
            <article
              className="prose"
              dangerouslySetInnerHTML={{
                __html:
                  doc.type === "MARKDOWN"
                    ? renderMarkdown(doc.content || "")
                    : doc.content || "<p>Empty document</p>",
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
