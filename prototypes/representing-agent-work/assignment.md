In the future, some scientific discoveries may come from agents that run entirely autonomously. But if they do — what are we going to be able to do with their findings?

In some cases, we might be able to use their findings without looking at them very closely. For instance, if an agent discovered a theorem and proved it with Lean, we can add it to a repository of known theorems that can be used in future proofs. Other findings, while not self-verifying, will be easy enough to check. Maybe the agent finds a factoid from an old book, and shows you the clipping --- great, you can use this insight. Or maybe it proposes a new drug, and it is cheap enough for your lab to synthesize and test in low-fi lab experiments before exploring it too much further.

But --- I think for a significant amount of these discoveries, it will be important to check them and unfortunately not very easy. Do you know that experience of reading a paper and saying "those claims in the abstract are technically correct but kind of misleading..." I suspect that is the feeling we will have after looking over a lot of agent work. Not because it's trying to mislead us, but because what we see in simple summary descriptions of research work rarely matches the underlying nuance.

And, if agents become as productive as many labs intend, they will be doing a large, large amount of work for the findings they provide to us. If it was hard enough for us to review the work of one of our collaborators --- whose work we might see once a week during a project --- it could become totally untenable to review if the agent is doing the _whole project_ before showing us.

In this assignment, we experiment with what really can be done to understand a trace of activity from a scientific agent. Are the raw logs enough? Q&A? Activity visualizations? If they're not, what's missing?

We provide a long trace from a real scientific discovery agent. You'll be trying out a variety of techniques for inspecting the trace --- including having an agent make a custom activity visualization --- and trying to earnestly get to the bottom of that trace to understand --- what was done, was it done correctly, were the conclusions sound? Then you'll try your best inspection approach on a trace of an agent run o your own data. By the end of this assignment, you'll have developed a personal sense for whether their is hope in helping people get to the bottom of agent traces and, if so, how they are going to do it.

# The trace

First, a trace. I'm giving you a trace that I am 99% sure _you will not understand_ without AI. That is okay. (I don't fully understand it either. But I know it much much better after doing this assignment.) Any non-trivial scientific discovery output by a recent bot is going to be in a domain you are not an expert it. So we'll make the tradeoff --- to work with something non-trivial, and you lucky soul are going to learn a bit about the domain of AI robustness.

You're going to be working with the output of a multi-agent science bot called ClaimSpy. This is a scientific discovery agent developed by researchers at University of Pennsylvania. It's task is to take in descriptions of potential scientific advances and then tell you how feasible it thinks those advances are on a scale from highly infeasible (scored as `-2`) to highly feasible (`+2`). This is a little different than the bots that we talked about in class, which more often take the format "find me some interesting things on this topic." But you'll see that the output it produces is still a scientific statement that needs to be checked.

Folder `data/claim515-results` contains all outputs from a single run of ClaimSpy. Don't look at it just yet. This run involved a lot of work ---- ClaimSpy took about 8 hours to produce it, and it did the work by running multiple experiments on machines with GPUs and by consulting literature.

Before looking at what ClaimSpy did, let's get familiar with the problem.

# The claim

ClaimSpy was given the task to assess the feasibility of this claim (you won't understand this the first time --- that's okay, read it anyway):

```
On 1,200 held-out file-transfer problems balanced between permitted and forbidden requests, with four files and four recipients, linear decoders of Qwen2.5-7B-Instruct's final prompt-token residual state identify the requested file and its permitted recipient with at least 90% accuracy each, even among incorrect authorization decisions. Patching a fixed set of at most 12 attention heads from correct runs containing the same permission facts in reordered table rows corrects at least 30% of all initial errors while changing no more than 3% of correct decisions. Decoders, heads, and donor-selection rules are fixed on separate development data, with decoders trained on both correct and incorrect development runs; test names and permission assignments are unseen.
```

None of us are experts in the domain of the claim, but luckily the instructor got into the weeds of it when designing this assignment and had an AI to help him peel back the layers. So let's unpack this together. And unpacking this is really important because you're going to spend the next few hours checking to see whether ClaimSpy actually managed to show that this was true. You're going to have to understand the nitty gritty of this claim.

Here is the simplified version of what the claims says:
1. This claim is about whether a particular model (Qwen2.5-7B-Instruct) is interpretable, i.e., in whether you can understand what it is doing based on its internal behavior.
2. It focuses on how that model does _authorization_ tasks, i.e., when it is asked to predict whether a particular computer file can be sent to a particular recipient.
3. The claim asks **if it is possible to infer what the model "knows" during prediction from the model's internal state**, in particular what the requested file is and who is the permitted recipient.
4. ... Then the claim covers a bunch of stipulations about how to check interpretability --- test on 1,200 test cases, try to read off the internal state using linear decoders, it should be possible to recover the correct information even the final prediction fails, etc...

Read my simplified version a few times until you feel like you get it. If you think you don't get it (not familiar enough with models/authorization/etc.), ask an AI or an instructor for help. Then go back and read the initial claim a few times until, again, you feel like you get it. Here you'll almost certainly need an AI to clear up terminology and other confusing bits. Take your time (at least 10 mins.) --- you won't be able to do anything useful until you have mostly wrapped your head around what the agent was trying to do. Before moving on, write out what you think an AI agent might do to try to show whether this claim is true. There's no right answer at this point, just collect your thoughts: ✏️

This is a big, complex claim. Apparently, this bot spent 8 hours trying to figure out whether or not it was true by reviewing a bunch of literature and running a bunch of AI experiments. At the end of it's prediction it said "it's probably true." (a score of +1 on a feasibility scale from -2 to +2) Why does it do it, and should we believe it?

Spend a couple of minutes looking at this claim. If you don't understand it, ask an LLM to help you unpack it in terms familiar to you. You'll be trying to decide whether you think ClaimSpy actually proved anything about it.

# The assignment!

**Continue from here**

# Lesson 1. What can I learn from agents' default outputs?

The first thing we can do is to read the outputs that the agent put out. These aren't always intended for human consumption. But together they contain all the context we have about what the agent did. Develop a sensitivity for what you can and _can't_ learn from the outputs by spending a time-boxed 10 minutes looking through them (no AI use yet). You might be surprised what you _can_ learn.

During the 10 minutes, try to answer:

What kinds of things did the agent do? ✏️ [Andrew answer - look at the literature, run experiments]
What evidence is it basing its "+1" off of? ✏️ [running experiments, including one with 95% accuracy, and a couple with 60-70%. I'm not quite sure what it means]
How likely do _you_ think the claim is to be true (-2 = very unlikely, -1 = somewhat unlikely, 0 = neither likely nor unlikely, +1 = somewhat likely, +2 = very likely)? ✏️ [0]
What is _your_ confidence (from 0–100%)? ✏️ [25%]
Why? ✏️ [I'm thrown off by the 60 and 70% numbers]
Did you find any useful files? What were they? What did they contain? ✏️ [the problem_515_final.md files]
Are there any other files you would be interested in looking into if you had more time? ✏️

# Lesson 2. What can I learn when I have access to AI Q&A?

Okay, so that's what you were able to learn through the logs. Now let's give us the next most basic AI capability we have at our disposal — AI Q&A. Time boxing yourself to 10 minutes again, talk with Claude Code about the data and try to learn as much as you can to answer (mostly) the same questions. 

When answering these questions, pay attention to what you're learning that you _didn't already know_. We're trying to build up a mental model of how these different tools complement each other, not what they can do in common.

What kinds of things did the agent do (only write changes in what you know)? ✏️  [apparently ran 6 experiments. 4 confirmed the claims, 2 did not confirm the sublcaims. in one of the experiments it was able to find that there was >95% accuracy in reading which file was requested using a linear decoder - neat!]
What evidence is it basing its "+1" off of (ditto)? ✏️ [I think it's the fact that the recipient decoding was ~70% in the experiments---but apparently it was also able to get a 95% accuracy on a follow-up task with more training. Looks like the patching of attention heads straight-up worked.]
How likely do _you_ think the claim is to be true (-2 to 2)? ✏️ [+1]
What is _your_ confidence (from 0–100%)? ✏️ [25%]
Why? ✏️ [I've now pinpointed that the major discrepancy seems to be in the recipient decoding... but actually now I see that that doesn't seem to be the reason for the +1. The +1 seems to be due to a piece of the literature and not the piece that I expected. It's 2510.06182]
What do you still want to look into? ✏️ [Is this actually what the model is trying to understand? Why is the "Mixing Mechanisms" paper the reason for the uncertainty, rather than "Legible failures", which seems to give the more damning evidence (that on a similar model---I think Base and Instruct are similar?---only ~30% was achieved, not 90%?)]

# Lesson 3. What can I learn when the claims is broken down into a claim tree?

The systems we've gone over in class have assumed that better visual representations of traces can lead to better understanding. Is that true? In the next few steps, we'll build up better visual representations, one piece at a time, and try to understand what each piece is giving us.

You can build up these visual representations in any code that you want. We recommend you use TypeScript, React, React-Flow (for creating graphs), and dagre (for automating the layout of the graphs). We know this class did not require TypeScript proficiency --- we apologize, and do this part of the assignment at your own risk if you don't understand how the pieces work. Feel free to skip any parts you don't feel comfortable doing.

Prompt your coding agent to take in the claim 515 dataset as input and build up a claim tree so that you can see how the overarching claim ClaimSpy is evaluating is decomposed into subclaims (different, more targeted claims that need to be individually explored to get evidence about the parent claim) and show the model's certainty about each of those claims after the exploration. Ask the coding agent to reign it in though --- don't show the evidence just yet, just the claim tree (And yes, you can copy and paste this paragraph into your coding agent.)

Open the view you just created in the browser. Spend up to 15 minutes with this claim veiw. Ask yourself the following questions. As you do, reprompt your coding agent as needed to make the claim tree view legible and useful.

Did you learn anything new about what ClaimSpy did from looking at the claim tree? ✏️ [just more of the same, except that sc3 is considered a bottleneck claims and it was not evaluated]
If so, what parts of the claim tree did you use? ✏️ [color and annotations on nodes]
Did you have to make any modifications to your claim tree? ✏️ [I added highlighting between the subclaims and the parent claim]

# Lesson 4. What can I learn if I have a more fully-featured evidence viewer?

You'll pretty soon come up against a bottleneck that it's hard to keep track of exactly what you think about this claim tree. So now's a good time to add some basic annotation ability. Tell your coding agent to let you add annotations to the claim tree (you can specify which parts) and to keep it persistent across refreshes of the page. Also ask it for a pane that you can open up in the app that shows you all of the annotations and lets you continue to edit it.

Once you have...
Add notes to various parts of the tree to represent things you believe about the claim and what you want to look into more deeply 🧑‍💻

# Lesson 4. What can I do with evidence views?

Now let's get you closer to the actual evidence. This is going to be the meat of this assignment --- you'll have to do a lot to your graph view to get the right kind of evidence showing up in a helpful way and be able to keep tabs on everything that you've found.

At the least, you'll want to add the following bits of evidence:
- paper previews
- experiment plans
- code listings
- relevant bits of code outputs
- annotation ability for all of these bits

Prompt your coding agent to add these in, and re-prompt to get things showing up in a way that helps you make sense of the trace. Over the course of the next 60 minutes, review the trace and update the view and update your answers to these questions:

What evidence is the agent basing its "+1" off of? ✏️
How likely do _you_ think the claim is to be true (-2 to 2)? ✏️
What is _your_ confidence (from 0–100%)? ✏️
Why? ✏️
What features were necessary in the evidence view for you to come to this understanding? ✏️ [man, you cannot beat the flexibilty and speed of QA. I kind of which I could just buidl up a case through QA, and then get a sense of how complete of a job I have done. I guess the big question is canvas vs. QA and I feel like I want the canvas to know how comprehensive a job I have done and QA to just move fast and flexibly. Here is a prompt that I wrote to try to get QA integrated: `Thanks, nice! Okay, for the next trick... When I make a note on it, I want to show it --- on the subclaim node, or the evidence viewer. Don't take up too much space, maybe show just a little at first that I can then expand. Do that first, then let's start planning --- I want a way to call Claude Code (you) from within the app, anchored on particular bits of information, to ask questions and fetch additional information. You can fill in some kind of chat window (maybe it's a split in the bottom pane), and I want you to be able to point out particular pieces of evidence (lines of code, parts of extracted excerpts, parts of results) that help answer those questions, if relevant. You can help me check this plan before we do it, as I want to still do it very simply and reliably... Good, though... * for "target is an ID the app already uses, like 515-sc4:code or a paper ID." --- if the right evidence _isn't_ yet in the app, then you can still find it and show it in the chat. * #1 no network calls --- can you just call claude through "claude -p" and doesn't this solve that issue? * #2, if we use claude -p, can you start in the "data/claim515-results" directory so that you have access to those files for additional context? * ... as we work through upcoming steps that involve web access and permissions, can we walk through them slowly with my confirmation so that I know what's going on? * #3, only fetch additional trace info * #4, let's stream if possible and there's a simple way to do it, let's do markdown format, and skip the "Save as note" button`] [Note: this part has been hard --- it takes a lot of engineering to get this system to be one that has Claude plugged in in a way that I am comfortable with. I think the main finding is that it takes a ton of work to make a functional evidence browser, and I probably _would_ be better served by just using basic QA over some period of time.] [I've had to add some extra prompts to ] [I really want to see what the code is doing --- it's pretty hard to understand!] [It's definitely helpful to look at the code and see examples of what was tested. Gosh this code is long.] [the example is super helpful. the citations are pretty helpful for checking which prompts were submitted. this test actually looks a lot less elaborate than I expected. the claims are serving as a useful index into what I want to check but not mucn more than that.] [I learned and found light confirmation that the hidden state is captured for many layers, not just one] [the QA continually helps me put the individual observations in context - like not to get too distracted by sc4 but instead look to sc102]

Here is an accelerator for adding an "Ask Claude" feature:

```
Add a chat with Claude to my trace viewer. Follow these requirements exactly; where a choice isn't
specified, use the default given. Keep the implementation as simple and readable as possible, and
ask me before adding any dependency.

## How Claude is called
- Call my local Claude Code with `claude -p`, nothing else. Put this call, and all process/network
  code, in ONE small, clearly commented file/function. The app makes no other network calls and
  writes no files.
- Run it with the trace folder (e.g. `data/claim515-results`) as the working directory, pass the
  prompt on stdin, and use exactly these flags:
  `claude -p --tools Read Grep Glob --permission-mode dontAsk --restricted --strict-mcp-config
   --output-format stream-json --verbose --include-partial-messages`
  Add `--resume <session_id>` for follow-up questions (take session_id from the final "result" event).
- Do NOT use `--allowedTools Read`: a bare Read rule approves reading files anywhere on disk.
- Before wiring this into the UI, walk me through testing the command in my terminal, one step at a
  time: (1) a question about the trace that it answers, (2) a request to read a file outside the
  folder, e.g. `../../assignment.md`, which must be refused. Show me each command and wait for my
  confirmation before running anything that touches permissions or the network.

## Anchoring
- Let me start a question from a specific thing: a node/card, a selected passage of text, selected
  lines of code, or an experiment result. Show what the question is about, and include its text
  (with line numbers for code) in the prompt.

## Citations that point at evidence
- Have Claude back up its answers with citations: each one names an item my UI shows (or, failing
  that, a trace file) and quotes exact text from it.
- Verify every quote against its item's text or file (ignore whitespace differences; for JSON
  files, also try with escapes like \n and \" undone), and mark citations that don't check out.
- Clicking a verified citation opens that item in the UI, scrolls to it, and highlights the quote
  (for code, the matching lines). Citations of files the UI doesn't show are listed with their path
  and quote.

## Defaults (don't ask me about these)
- Chat lives in a split of the existing details panel; answers stream in as they arrive and render
  as Markdown (tables included).
- While waiting, show that Claude is working, plus its latest tool call.
- Keep the conversation across page refreshes; add a way to start a new chat.
- No other features.
```

# Lesson 5. What can I learn when I bring Q&A back in again?

When did you actually look at the evidence?

... What do you want from these various representations?
[for me, I think it is the ability to pull a bunch of findings together in one place.]

# Lesson 6. How can I fast-track review of a trace from an agent run on my own data?

**Have students run Claude on their directory and output a trace of its reasoning.**
Probably ask it it to describe its reasoning, output its intermediate files and artifacts to a known place.

# Reflections

What are the different representations good for? Which ones do you think you would probably use if...
* you were trying to test the feasibilty of an approach?
* you were trying to publish the results under your name?

Ask the agent to find something surprising in your data, and produce it in a trace with this format:

TODO: generate JSON format that involves:
- claims that were proven
  - for each one, subclaims that need to be assumed, confirmed, or ruled out
  - the status of each of these claims
- for each step of analysis...
  - the alternatives that were considered as next steps
  - if a step was ruled out and not taken, why --- made irrelevant by another step, low priority, error
  - what claim / subclaim was it addressing. Okay if it was addressing multiple.
  - why the step was taken --- why it was thought useful to the subclaim, why this particular approach
  - the plan - what needed to happen in that step - look up literature, analyze data, produce a visualization, etc.
  - the inputs to the step - (data files, input from previous steps, etc.; for files, include a specific path)
  - the outputs of the step - (new files (include specific path))
    - pointers to short verbatim excerpts of the files that can be consulted for context
  - the degree of force the evidence has on the claim - strongly supports, weakly support, weakly contradicts, strongly contradicts, equivocal

Plug it into your interface above.

```json
```

Probably have people send Xiaorui a message with your reflections so he can check.
We are going to talk about this during discussion time in class.

# Old content