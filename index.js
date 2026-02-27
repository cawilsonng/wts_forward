const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
require('dotenv').config();

console.log('Starting WhatsApp Bot...');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', (qr) => {
    console.log('\n--- SCAN THIS QR CODE WITH WHATSAPP ---');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('\n✅ Client is ready!');
});

// Load the target phone number from environment variables
const TARGET_PHONE_NUMBER = process.env.TARGET_PHONE_NUMBER;

if (!TARGET_PHONE_NUMBER) {
    console.error('❌ ERROR: TARGET_PHONE_NUMBER is not set in the .env file.');
    process.exit(1);
}

client.on('message', async msg => {
    // Do not process messages sent by the bot itself
    if (msg.fromMe) return;

    if (msg.from === TARGET_PHONE_NUMBER) {
        // If the specific phone number sends a message, consider it a command
        if (msg.body.startsWith('!reply ')) {
            const parts = msg.body.split(' ');
            if (parts.length >= 3) {
                const targetNumber = parts[1];
                const replyContent = parts.slice(2).join(' ');

                try {
                    await client.sendMessage(`${targetNumber}@c.us`, replyContent);
                    await msg.reply(`✅ Reply successfully sent to ${targetNumber}`);
                } catch (err) {
                    await msg.reply(`❌ Failed to send reply: ${err.message}`);
                }
            } else {
                await msg.reply('⚠️ Invalid format. Use: !reply <number> <message>');
            }
        }
    } else {
        // If someone else sends a message, forward it to the specific phone number
        try {
            const contact = await msg.getContact();
            const name = contact.name || contact.pushname || 'Unknown';
            const senderNumber = contact.number;

            const forwardedMessage = `${name} send you a message: ${msg.body}\n\n💡 _To reply to this person, send:_ \n!reply ${senderNumber} your message here`;

            await client.sendMessage(TARGET_PHONE_NUMBER, forwardedMessage);
        } catch (err) {
            console.error('Error forwarding message:', err);
        }
    }
});

client.on('disconnected', (reason) => {
    console.log('Client was logged out', reason);
});

client.initialize();
