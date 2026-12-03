
export interface IRagQueryPayload {
    query: string;
    limit?: number;
    sourceType?: string;
}



export const queeryragservice = async (payload:IRagQueryPayload) =>{
    const res = await httpClient.post("/rag/query", payload);
    return res.data;
}

export const queeryragservicevStudent = async () =>{
    const res = await httpClient.post("/rag/query", {...payload, sourceType:"student"});
    return res.data;
}

export const queeryragservicevTeacher = async () =>{
    const res = await httpClient.post("/rag/query", {...payload, sourceType:"teacher"});
    return res.data;
}