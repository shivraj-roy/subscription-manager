import { Clipboard, Toast, showInFinder, showToast } from "@raycast/api";
import { writeFile } from "fs/promises";
import { homedir } from "os";
import { join } from "path";
import { Subscription } from "./types";

const CSV_COLUMNS: (keyof Subscription)[] = [
  "name",
  "amount",
  "currency",
  "billingCycle",
  "billingDay",
  "startDate",
  "category",
  "list",
  "status",
  "paymentMethod",
  "notes",
];

function csvCell(value: unknown): string {
  if (value === undefined || value === null) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toJSON(subscriptions: Subscription[]): string {
  return JSON.stringify(subscriptions, null, 2);
}

export function toCSV(subscriptions: Subscription[]): string {
  const header = CSV_COLUMNS.join(",");
  const rows = subscriptions.map((sub) => CSV_COLUMNS.map((col) => csvCell(sub[col])).join(","));
  return [header, ...rows].join("\n");
}

function timestampedFilename(extension: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `subscriptions-${stamp}.${extension}`;
}

async function saveToDownloads(contents: string, extension: string): Promise<string> {
  const filePath = join(homedir(), "Downloads", timestampedFilename(extension));
  await writeFile(filePath, contents, "utf-8");
  return filePath;
}

export async function exportToFile(subscriptions: Subscription[], format: "json" | "csv"): Promise<void> {
  if (subscriptions.length === 0) {
    await showToast({ style: Toast.Style.Failure, title: "Nothing to export" });
    return;
  }
  try {
    const contents = format === "json" ? toJSON(subscriptions) : toCSV(subscriptions);
    const filePath = await saveToDownloads(contents, format);
    await showToast({
      style: Toast.Style.Success,
      title: `Exported ${subscriptions.length} subscription${subscriptions.length !== 1 ? "s" : ""}`,
      message: `Saved to Downloads as ${format.toUpperCase()}`,
      primaryAction: {
        title: "Show in Finder",
        onAction: () => showInFinder(filePath),
      },
    });
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Export failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function copyToClipboard(subscriptions: Subscription[], format: "json" | "csv"): Promise<void> {
  if (subscriptions.length === 0) {
    await showToast({ style: Toast.Style.Failure, title: "Nothing to export" });
    return;
  }
  const contents = format === "json" ? toJSON(subscriptions) : toCSV(subscriptions);
  await Clipboard.copy(contents);
  await showToast({
    style: Toast.Style.Success,
    title: `Copied ${subscriptions.length} subscription${subscriptions.length !== 1 ? "s" : ""}`,
    message: `As ${format.toUpperCase()}`,
  });
}
