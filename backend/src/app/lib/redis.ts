import { createClient } from 'redis';

// Docker (or any host that sets REDIS_HOST) uses these variables.
// Without REDIS_HOST the existing Redis Cloud settings are used, as before.
const host = process.env.REDIS_HOST;

export const redisClient = createClient(
    host
        ? {
            password: process.env.REDIS_PASSWORD || undefined,
            socket: { host, port: Number(process.env.REDIS_PORT || 6379) }
        }
        : {
            username: 'default',
            password: '18zKQktkKd4KglGyzJfl9zSki9WkW0Du',
            socket: {
                host: 'supersafe-glass-resonant-14604.db.redis.io',
                port: 13305
            }
        }
);

redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
});

let redisConnecting: Promise<void> | null = null;

export const connectRedis = async (): Promise<void> => {
    if (redisClient.isOpen) return;
    if (redisConnecting) return redisConnecting;

    redisConnecting = redisClient
        .connect()
        .then(() => {})
        .catch((err) => {
            console.error('Failed to connect to Redis:', err);
        })
        .finally(() => {
            redisConnecting = null;
        });

    return redisConnecting;
};


