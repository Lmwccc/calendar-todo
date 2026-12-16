import assert from "node:assert/strict";

// Run in a separate process. No network calls or real credentials are used.
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test";
process.env.DEEPSEEK_API_KEY = "test";
let quota = false;
let models = 0;
let calls = 0;
let history = [];
const original = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  const { pathname } = new URL(url instanceof Request ? url.url : url);
  if (pathname === "/auth/v1/user") return Response.json({id: "user-1"});
  if (pathname === "/rest/v1/rpc/consume_calendar_chat") {
    calls++;
    assert.deepEqual(JSON.parse(options.body), {});
    return quota === null ? Response.json({message:"error"}, {status:400}) : Response.json(quota);
  }
  if (pathname === "/rest/v1/user_settings") return Response.json({ai_summary:""});
  if (pathname === "/rest/v1/ai_chats") {
    history = JSON.parse(options.body);
    return new Response(null, {status:201});
  }
  if (pathname.endsWith("/chat/completions")) {
    models++;
    const chunks = [{index:0,delta:{role:"assistant",content:"hello!"},finish_reason:null},
                    {index:0,delta:{},finish_reason:"stop"}];
    const stream = chunks.map(choice => "data: " + JSON.stringify({
      id:"chatcmpl-test",created:1700000000,model:"deepseek-chat",object:"chat.completion.chunk",choices:[choice]
    }) + "\n\n").join("") + "data: [DONE]\n\n";
    return new Response(stream, {headers:{"content-type":"text/event-stream"}});
  }
  throw new Error("No external calls expected");
};
const { POST } = await import("../app/api/chat/route.ts");
const run = async (authenticated, content = "hello") => {
  const headers = authenticated ? {Authorization: "Bearer example"} : {};
  const result = await POST(new Request("http://localhost/api/chat", {
    method: "POST", headers,
    body: JSON.stringify({userId:"ignored", messages:[{role:"user",content}]}),
  }));
  const body = await result.text();
  if (result.status === 200) assert.match(body, /hello!/);
  return result.status;
};
try {
  assert.equal(await run(false), 401);
  assert.equal(await run(true, ""), 400);
  assert.equal(await run(true, "x".repeat(33000)), 413);
  assert.equal(calls, 0);
  assert.equal(await run(true), 429);
  quota = null;
  assert.equal(await run(true), 503);
  assert.equal(calls, 2);
  assert.equal(models, 0);
  quota = true;
  assert.equal(await run(true), 200);
  assert.equal(models, 1);
  assert.deepEqual(history.map(row => row.user_id), ["user-1","user-1"]);
  console.log("PASS: authorized AI stream and ownership of saved messages");
  console.log("PASS: auth, validation, request size, quota denial and quota outage");
} finally {
  globalThis.fetch = original;
}
