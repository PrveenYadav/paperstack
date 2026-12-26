"use client";

import React, { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";

interface SheetEditorProps {
  value: string;
  readOnly?: boolean;
  onChange?: (nextJson: string) => void;
}

export function parseSheetData(raw: string): string[][] {
  if (!raw || !raw.trim()) {
    return [
      ["Item", "Category", "Status", "Notes"],
      ["Q1 Roadmap", "Product", "In Progress", "Target launch May"],
      ["Design System", "UI/UX", "Done", "4 themes + palettes"],
    ];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && Array.isArray(parsed[0])) {
      return parsed.map((row: unknown[]) => row.map((c) => String(c ?? "")));
    }
  } catch {
    // fallback: parse CSV/TSV lines
    const lines = raw.split(/\r?\n/).filter(Boolean);
    if (lines.length > 0) {
      return lines.map((line) => line.split(",").map((c) => c.trim()));
    }
  }
  return [
    ["Column A", "Column B", "Column C"],
    ["", "", ""],
  ];
}

export function SheetEditor({ value, readOnly = false, onChange }: SheetEditorProps) {
  const rows = useMemo(() => parseSheetData(value), [value]);
  const colCount = Math.max(1, ...rows.map((r) => r.length));

  const commit = (next: string[][]) => {
    onChange?.(JSON.stringify(next));
  };

  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    const next = rows.map((r, ri) =>
      ri === rIdx
        ? Array.from({ length: colCount }, (_, ci) => (ci === cIdx ? val : r[ci] ?? ""))
        : [...r]
    );
    commit(next);
  };

  const addRow = () => {
    commit([...rows, Array.from({ length: colCount }, () => "")]);
  };

  const addCol = () => {
    commit(rows.map((r, i) => [...r, i === 0 ? `Col ${colCount + 1}` : ""]));
  };

  const deleteRow = (rIdx: number) => {
    if (rows.length <= 1) return;
    commit(rows.filter((_, i) => i !== rIdx));
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[var(--panel)] rounded-[18px] border border-[var(--line)] shadow-[var(--shadow)] overflow-hidden">
      {!readOnly && (
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--line)] bg-[var(--panel2)]/50">
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>
          <button
            type="button"
            onClick={addCol}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--line)] text-xs font-semibold hover:bg-[var(--panel2)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Column</span>
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-xs">
          <tbody>
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={
                  rIdx === 0
                    ? "bg-[var(--panel2)] font-bold"
                    : "hover:bg-[var(--panel2)]/40"
                }
              >
                <td className="w-9 text-center text-[10px] text-[var(--muted)] border border-[var(--line)] bg-[var(--panel2)]/60 select-none">
                  {rIdx + 1}
                </td>
                {Array.from({ length: colCount }, (_, cIdx) => (
                  <td
                    key={cIdx}
                    className="border border-[var(--line)] min-w-[120px] p-0"
                  >
                    {readOnly ? (
                      <div className="px-3 py-2">{row[cIdx] ?? ""}</div>
                    ) : (
                      <input
                        value={row[cIdx] ?? ""}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        className={`w-full px-3 py-2 bg-transparent outline-none focus:bg-[var(--accent-light)]/40 ${
                          rIdx === 0 ? "font-bold" : ""
                        }`}
                      />
                    )}
                  </td>
                ))}
                {!readOnly && rows.length > 1 && (
                  <td className="w-8 border border-[var(--line)] text-center">
                    <button
                      type="button"
                      onClick={() => deleteRow(rIdx)}
                      title="Delete row"
                      className="p-1 text-[var(--muted)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
