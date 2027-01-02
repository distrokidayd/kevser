export function canSaveHouse(current,userId,sessionId){
  return Boolean(userId && sessionId && current?.approved === true &&
    current.userId === userId && current.sessionId === sessionId);
}

export function publisherState(profile,application,admin=false){
  const approved=admin||profile?.is_publisher===true||profile?.role==="publisher";
  const status=application?.status||profile?.publisher_status;
  return {approved,status:approved?"approved":status==="approved"?"sync":status==="pending"||status==="rejected"?status:"none"};
}
