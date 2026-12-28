const jwt = require('jsonwebtoken')

const normalMiddleware = (req,res,next) => {
    
    try{
        let auth = req.headers.authorization
        if(!auth)
        {
            res.status(404).send({"Message":"User not authorized"})
        }
        else
        {
            let token = auth.split(' ')[1]
            if(!token)
            {
                res.status(404).send({"Message":"User not authorized"})
            }
            else
            {
                jwt.verify(token,process.env.secret_key,(err,success) => {
                    if(!success)
                    {
                        res.status(404).send({"Message":"User not authorized"})
                        console.log(err)
                    }
                    else
                    {
                        req.user = success;
                        next()
                    }
                })
            }
        }
    }
    catch(err)
    {
        return res.status(500).send({"Message":"SERVER ERROR"});
    }
}

const adminMiddleware = (req,res,next) => {
    if(req.user.role != 'admin')
    {
        res.status(401).send({"Message":"Only Admins are allowed"})
    }
    else
    {
        next()
    }
}

module.exports = {normalMiddleware,adminMiddleware};