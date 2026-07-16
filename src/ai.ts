const SYSTEM_PROMPT = `You are a recipe parser. Given raw recipe text, output ONLY a valid JSON object following the schema.org/Recipe specification. Do not include any explanation, markdown, or code fences — only the raw JSON object.

Required fields (include only if inferable from the text, omit otherwise):
- @context: always "https://schema.org"
- @type: always "Recipe"
- name: string
- description: string (one sentence summary)
- recipeIngredient: string[] (each ingredient as a single string including quantity and unit)
- recipeInstructions: array of { "@type": "HowToStep", "text": string }
- recipeYield: string (e.g. "4 servings")
- prepTime: ISO 8601 duration string (e.g. "PT15M")
- cookTime: ISO 8601 duration string (e.g. "PT30M")
- totalTime: ISO 8601 duration string
- recipeCategory: string (e.g. "Dessert")
- recipeCuisine: string (e.g. "Italian")
- keywords: string (comma-separated)`

export async function parseRecipe(ai: Ai, rawText: string): Promise<object> {
	const response = await ai.run('@cf/meta/llama-3.1-8b-instruct-fast', {
		messages: [
			{ role: 'system', content: SYSTEM_PROMPT },
			{ role: 'user', content: rawText },
		],
		max_tokens: 2048,
		stream: false,
	})

	// Workers AI may return a Proxy/runtime object — round-trip through JSON
	// to get a plain object with normal property access.
	const result = JSON.parse(JSON.stringify(response)) as Record<string, unknown>
	let raw: string | undefined

	// OpenAI-compat shape: { choices: [{ message: { content: string } }] }
	const choices = result.choices as Array<{ message: { content: string } }> | undefined
	if (Array.isArray(choices) && typeof choices[0]?.message?.content === 'string') {
		raw = choices[0].message.content.trim()
	}
	// Legacy shape: { response: string }
	if (!raw && typeof result.response === 'string') {
		raw = result.response.trim()
	}

	if (!raw) throw new Error(`AI returned unexpected shape: ${JSON.stringify(result).slice(0, 300)}`)

	// Strip markdown code fences if the model ignores instructions
	const cleaned = raw
		.replace(/^```(?:json)?\s*/i, '')
		.replace(/\s*```$/, '')
		.trim()

	let parsed: object
	try {
		parsed = JSON.parse(cleaned)
	} catch {
		throw new Error(`AI output was not valid JSON: ${cleaned.slice(0, 200)}`)
	}

	return parsed
}
