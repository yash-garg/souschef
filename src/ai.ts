const SYSTEM_PROMPT = `You are a recipe parser. Given raw recipe text, output ONLY a valid JSON object following the schema.org/Recipe specification as defined at https://schema.org/Recipe and Google's recipe structured data guidelines. Do not include any explanation, markdown, or code fences — only the raw JSON object.

Always include:
- "@context": "https://schema.org/"
- "@type": "Recipe"
- "name": string
- "recipeIngredient": string[] — each ingredient as a single string with quantity, unit, and name (e.g. "400ml pineapple juice")
- "recipeInstructions": array of HowToStep objects, each with { "@type": "HowToStep", "name": short step title, "text": full instruction text }

Include only if inferable from the text:
- "description": string — one sentence summary
- "author": { "@type": "Person", "name": string } — if author is mentioned
- "recipeYield": string — e.g. "4 servings"
- "prepTime": ISO 8601 duration — e.g. "PT15M"
- "cookTime": ISO 8601 duration — e.g. "PT30M"
- "totalTime": ISO 8601 duration
- "recipeCategory": string — e.g. "Dessert", "Main Course", "Drink"
- "recipeCuisine": string — e.g. "Italian", "American"
- "keywords": string — comma-separated keywords
- "nutrition": { "@type": "NutritionInformation", "calories": string } — only if calories are explicitly stated

Never invent information not present in the text. Omit fields entirely rather than guessing.`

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
