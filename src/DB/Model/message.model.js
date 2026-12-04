import { model, Schema, Types } from "mongoose";


const messageSchema = new Schema({
    content: {
        type: String,
        required: function () {
            return this.images?.length ? false:true
        }
    },
    images:{
        type:[String]
    },
    to:{
        type:Types.ObjectId,
        required:true,
        ref:"Users"
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    toJSON: {
        virtuals: true,
        getters: true,
        transform(doc, ret) {
            delete ret.id
            return ret
        }
    },
    toObject: {
        virtuals: true,
        getters: true
    },
    virtuals: {
        fullName: {
            get() {
                return this.firstName + " " + this.lastName
            },
            set(value) {
                const [firstName, lastName] = value.split(" ")
                if (!firstName || !lastName) {
                    errorResponse({ msg: "In valid name", statuscode: StatusCodes.BAD_REQUEST })
                }
                this.set("firstName", firstName)
                this.set("lastName", lastName)
            }
        }
    }
}
)
export const messageModel=model("Messages",messageSchema)