import { Hono } from 'hono'

type Bindings = {
	RECIPES: KVNamespace
	AI: Ai
}

const app = new Hono<{ Bindings: Bindings }>()

app.get('/', (c) => c.text('hello souschef'))

export default app
