const TTL_SECONDS = 86400 // 24 hours

export async function saveRecipe(
	kv: KVNamespace,
	id: string,
	jsonLd: object
): Promise<void> {
	await kv.put(id, JSON.stringify(jsonLd), { expirationTtl: TTL_SECONDS })
}

export async function getRecipe(
	kv: KVNamespace,
	id: string
): Promise<object | null> {
	const raw = await kv.get(id)
	if (!raw) return null
	try {
		return JSON.parse(raw)
	} catch {
		return null
	}
}
