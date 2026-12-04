import exp from "express"
import chalk from "chalk"
import { router as userRouter,routes as userRoutes } from "./Modules/User/user.controller.js"
import { test_DB_connection } from "./DB/DB.connection.js"
import cors from "cors"
import { redisClient } from "./DB/redis.connection.js"
import {router as messageRouter,routes as messageRoutes} from "./Modules/Message/message.controller.js"
export const Boostrap=async()=>{
const app=exp()
app.use(exp.json())
app.use(cors({
    origin:"*"
}))
await test_DB_connection()
app.use("/uploads",exp.static("./uploads"))
app.use(userRoutes.base,userRouter)
app.use(messageRoutes.base,messageRouter)
app.use((err,req,res,next)=>{
    //console.log(err)
    const status=err.cause?.statuscode||500
    res.status(status).json({
        errmsg:err.message,
        errOptions:err.cause?.options
    })
})
app.listen(process.env.PORT,()=>{
    console.log(chalk.greenBright("Server is runnig"))
})
}