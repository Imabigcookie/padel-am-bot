// Bot username is resolved at runtime via ctx.api.getMe()
export async function getBotUsername(ctx: { api: { getMe: () => Promise<{ username?: string }> } }): Promise<string> {
  const me = await ctx.api.getMe();

  return me.username ?? "PlayPadelAM";
}
