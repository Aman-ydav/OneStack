"use client";

import { ImageConvertTool } from "@/components/tools/ImageConvertTool";
import { ImageCompressTool } from "@/components/tools/ImageCompressTool";
import { ImageResizeTool } from "@/components/tools/ImageResizeTool";
import { DocConvertTool } from "@/components/tools/DocConvertTool";
import { PdfCompressTool } from "@/components/tools/PdfCompressTool";
import { ShortenTool } from "@/components/tools/ShortenTool";
import { QrTool } from "@/components/tools/QrTool";
import {
  FromImagesTool, MergeTool, OrganizeTool, RotateTool, SplitTool, ToImagesTool, ExtractTextTool,
} from "@/components/tools/PdfTools";
import { acceptFor, hintFor, type ToolSpec } from "@/lib/seo/pages";

/** Renders the real, working tool for a landing page, preset from its ToolSpec. */
export function SeoTool({ tool }: { tool: ToolSpec }) {
  switch (tool.kind) {
    case "image-convert":
      return <ImageConvertTool defaultFormat={tool.to} accept={acceptFor(tool.from)} hint={hintFor(tool.from)} />;
    case "image-compress":
      return <ImageCompressTool targetKb={tool.targetKb} format={tool.format} />;
    case "image-resize":
      return <ImageResizeTool />;
    case "pdf-merge":
      return <MergeTool />;
    case "pdf-split":
      return <SplitTool />;
    case "pdf-rotate":
      return <RotateTool />;
    case "pdf-organize":
      return <OrganizeTool />;
    case "pdf-compress":
      return <PdfCompressTool level={tool.level} targetKb={tool.targetKb} />;
    case "pdf-to-images":
      return <ToImagesTool defaultFormat={tool.format} />;
    case "pdf-extract-text":
      return <ExtractTextTool />;
    case "images-to-pdf":
      return <FromImagesTool />;
    case "doc-convert":
      return <DocConvertTool source={tool.source} defaultTarget={tool.target} />;
    case "shorten":
      return <ShortenTool />;
    case "qr":
      return <QrTool defaultKind={tool.qrKind} />;
  }
}
