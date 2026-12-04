import { createClient } from "redis"
import chalk from "chalk"

export const redisClient = createClient({
    url: "redis://127.0.0.1:6379",
    database: 1,
    RESP:2
})

//In cmd net stop redis: to shut down redis server
//In cmd net start redis: to start redis

redisClient
    .on("error", (err) => console.log(chalk.red("Redis connection error",err)))
    .on("connect", () => console.log(chalk.green("Redis connected")))
    .connect()