import { Hono } from 'hono'
import { parseRecipe } from './ai'
import { saveRecipe, getRecipe } from './kv'
import { homePage, recipePage, errorPage } from './ui'

type Bindings = {
	RECIPES: KVNamespace
	AI: Ai
}

function randomId(length = 8): string {
	const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
	let id = ''
	const bytes = crypto.getRandomValues(new Uint8Array(length))
	for (const b of bytes) id += chars[b % chars.length]
	return id
}

export function createRouter() {
	const app = new Hono<{ Bindings: Bindings }>()

	// Home page
	app.get('/', (c) => c.html(homePage()))

	// Parse recipe
	app.post('/parse', async (c) => {
		const body = await c.req.parseBody()
		const rawText = (body['recipe'] as string | undefined)?.trim()

		if (!rawText) {
			return c.html(errorPage(400, 'No recipe text provided.'), 400)
		}

		let jsonLd: object
		try {
			jsonLd = await parseRecipe(c.env.AI, rawText)
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'AI parsing failed.'
			if (msg.includes('not valid JSON')) {
				return c.html(
					errorPage(422, 'Could not parse AI response as JSON. Try again or simplify the recipe text.'),
					422
				)
			}
			const detail = err instanceof Error ? err.message : String(err)
			return c.html(errorPage(502, `AI service error: ${detail}`), 502)
		}

		const id = randomId()
		await saveRecipe(c.env.RECIPES, id, jsonLd)

		return c.redirect(`/r/${id}`, 303)
	})

	// Raw JSON-LD endpoint (fallback for Mealie if HTML scraping is blocked)
	app.get('/r/:id/json', async (c) => {
		const id = c.req.param('id')
		const jsonLd = await getRecipe(c.env.RECIPES, id)
		if (!jsonLd) return c.json({ error: 'Not found or expired' }, 404)
		return c.body(JSON.stringify(jsonLd, null, 2), 200, {
			'Content-Type': 'application/ld+json; charset=UTF-8',
		})
	})

	// Recipe page
	app.get('/r/:id', async (c) => {
		const id = c.req.param('id')
		const jsonLd = await getRecipe(c.env.RECIPES, id)

		if (!jsonLd) {
			return c.html(
				errorPage(404, 'Recipe not found or link has expired (links are valid for 1 h).'),
				404
			)
		}

		return c.html(recipePage(id, jsonLd))
	})

	return app
}
