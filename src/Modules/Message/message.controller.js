import { Router } from "express";
import * as messageServices from "./message.service.js";
import { uploadFile } from "../../Utils/multer.js";
import { successResponse } from "../../Utils/success.response.js";

export const router=Router()
export const routes={
    base:"/messages",
    sendMessage:"/send-message", //Post
}


router.post(routes.sendMessage,uploadFile("messages").array("images"),async(req,res)=>{
    const {content,to}=req.body
    const images=req.files.map(ele=>ele.path)
    const {data}=await messageServices.sendMessage(content,images,to)
    successResponse({msg:"Messages sent",res,data})
})