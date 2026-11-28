export const errorResponse=({msg="Error",statuscode,options})=>{
    throw new Error(msg,{
        cause:{
            statuscode,
            options
        }
    })
}