import type { NextApiRequest, NextApiResponse } from "next";
import { getWnft, WnftArgs } from "wnft";
import { z } from "zod";

const ImageUrlSchema = z
  .string()
  .url()
  .refine((value) => new URL(value).protocol === "https:", {
    message: "Image URLs must use HTTPS.",
  });

const QuerySchema = z.object({
  theme: z.union([z.literal("light"), z.literal("dark")]),
  title: z.string().min(1).max(200),
  featuredImageUrl: ImageUrlSchema.optional(),
  avatarUrl: ImageUrlSchema.optional(),
  displayName: z.string().min(1).max(120),
  address: z.string().min(1).max(120),
  accent: z.union([
    z.literal("blue"),
    z.literal("green"),
    z.literal("indigo"),
    z.literal("orange"),
    z.literal("pink"),
    z.literal("purple"),
    z.literal("red"),
    z.literal("teal"),
    z.literal("yellow"),
    z.literal("foreground"),
  ]),
});

export default async function wnftApi(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).end();
    return;
  }

  const parse = QuerySchema.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid wnft parameters." });
    return;
  }

  const args: WnftArgs = {
    theme: parse.data.theme,
    title: parse.data.title,
    featuredImageUrl: parse.data.featuredImageUrl ?? null,
    avatarUrl: parse.data.avatarUrl ?? null,
    displayName: parse.data.displayName,
    address: parse.data.address,
    accent: parse.data.accent,
  };

  try {
    const wnft = await getWnft(args, { size: 1000 });
    const cacheTime = 31 * 24 * 60 * 60;
    res.setHeader(
      "Cache-Control",
      `public, s-maxage=${cacheTime}, stale-while-revalidate=${cacheTime}, must-revalidate, max-age=0`,
    );
    res.setHeader("Content-Type", "image/png");
    res.status(200).send(wnft);
  } catch {
    res.status(500).json({ error: "Failed to generate wnft image." });
  }
}
