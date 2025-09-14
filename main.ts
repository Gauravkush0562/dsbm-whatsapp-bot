import { createBot, createProvider, createFlow, addKeyword, MemoryDB } from '@builderbot/bot'
import { BaileysProvider } from '@builderbot/provider-baileys'
import fetch from 'node-fetch' // only needed if Node.js < 18

// === Welcome Flow ===
const welcomeFlow = addKeyword<BaileysProvider, MemoryDB>(['hi', 'hello', 'hey'])
    .addAnswer('Ey! welcome', null, async (ctx, { state, flowDynamic }) => {
        // Check if we already know the user's name
        const userName = await state.get('name')
        if (userName) {
            await flowDynamic([`Welcome back, ${userName}! 😃`, 'I will send you a funny image'])
            return false // stop here, no need to ask name again
        }
    })
    .addAnswer('Your name is?', { capture: true }, async (ctx, { flowDynamic, state }) => {
        // Save the name to state
        await state.update({ name: ctx.body })
        await flowDynamic([`Nice! ${ctx.body}`, 'I will send you a funny image'])
    })
    .addAction(async (_, { flowDynamic }) => {
        try {
            const dataApi = await fetch(`https://shibe.online/api/shibes?count=1&urls=true&httpsUrls=true`)
            const [imageUrl] = await dataApi.json()
            await flowDynamic([{ body: '😜', media: imageUrl }])
        } catch (err) {
            await flowDynamic('⚠️ Oops! Could not fetch the image.')
            console.error(err)
        }
    })

// === Main Bot Entry ===
const main = async () => {
    const adapterDB = new MemoryDB()
    const adapterFlow = createFlow([welcomeFlow])
    const adapterProvider = createProvider(BaileysProvider)

    adapterProvider.initHttpServer(process.env.PORT || 3000)

    await createBot({
        flow: adapterFlow,
        provider: adapterProvider,
        database: adapterDB,
    })
}

main()
