"use server";

import { queeryragservice } from "./rag.service";

export const queryRagAction = async(query:string) =>{

    try{
        const res = await queeryragservice({query:query, limit:5});
        return res;
        if(res?.data?.asn){
            return {
                success:true,
                error:"No answer found from AI Please try again ",
                data:res.data.answer
            }
        }
        let answer = res?.data?.answer; 
        // if the answr is an object then convert it to string 
    if(typeof answer === "object" && answer !== null)
        {
            if("student" in answer && "teacher" in answer && answer.Array.isArray(answer.student) && answer.student.length > 0){
                answer = JSON.stringify(answer.student);
                const teacherAnswer = JSON.stringify(answer.teacher);
                const student = answer.student.slice(0,5)
                const teacher = answer.teacher.slice(0,5)

                if(student.length > 0 && teacher.length > 0){
                    answer = {
                        student:`I fond ${student.length} student answers and here are the first 5 answers: ${student}`,
                        teacher:`I found ${teacher.length} teacher answers and here are the first 5 answers: ${teacher} Who may help you with your query:\n\n. `+ student.map((s:any ,i:number)=> {
                       let text =``  
                       if(s.name) text+=`Name:${s.name}\n`
                       if(s.Phone) 
                    })`
                    }
                }
            }
           
        }
  let sourceType = (res?.data?.sources[0]?.similarity?.sourceType || null) *100;
        return {
            success:true,
            error:null,
            data:answer,
            sourceType:res?.data?.sourceType
        }
    }

    catch(err){
        console.log(err);
    }
}