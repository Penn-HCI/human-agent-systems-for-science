In the future, some scientific discoveries may come from agents that run entirely autonomously. But if they do — what are we going to be able to do with their findings?

In some cases, we might be able to use their findings without looking at them very closely. For instance, if an agent discovered a theorem and proved it with Lean, we can add it to a repository of known theorems that can be used in future proofs. Other findings, while not self-verifying, will be easy enough to check. Maybe the agent finds a factoid from an old book, and shows you the clipping --- great, you can use this insight. Or maybe it proposes a new drug, and it is cheap enough for your lab to synthesize and test in low-fi lab experiments before investing further in it.

But --- I think for a significant amount of these discoveries, it will be important to check the discovery and unfortunately not very easy. Do you know that experience of reading a paper and realizing that the claims from the paper's abstract aren't very well backed up by the rest of the paper? I suspect that this feeling will become very familiar when we are looking over a lot of agent work --- the agent's summary will be technically correct, but misleading when you look at the details.

If agents become as productive as many labs intend, then their discoveries will be based on large, large amounts of work. If it's hard enough for us to keep up with what human collaborators on our team are doing, just imagine what it will be like with agents, which the _whole project_  for us before showing us any of the work.

In this assignment, we experiment with what can be done to facilitate human understanding of traces of activity from a scientific agent. Are the raw logs enough? Q&A? Activity visualizations? If they're not, what's missing?

We provide a long trace from a real scientific discovery agent. You'll be trying out a variety of techniques for inspecting the trace --- including having an agent make a custom activity visualization --- and trying to earnestly get to the bottom of that trace to understand what was done, whether it done correctly, and whether the conclusions were sound? Then you'll try your best inspection approach on a trace of an agent run on your own data. By the end of this assignment, you'll have developed a sense for whether their is hope in helping people get to the bottom of agent traces and, if so, the best ways for doing it.

# The trace

First, a trace. I'm giving you a trace that I am 99% sure _you will not understand_ without AI. That is okay. (I don't fully understand it either. But I know it much much better after doing this assignment.) Any non-trivial scientific discovery output by a recent bot is going to be in a domain you are not an expert it. So we'll make the tradeoff --- to work with something non-trivial, you lucky soul are going to learn a bit about the domain of AI robustness.

You're going to be working with the output of a multi-agent science bot called ClaimSpy. This is a scientific discovery agent developed by researchers at University of Pennsylvania. Its task is to take in descriptions of potential scientific advances and then tell you how feasible it thinks those advances are on a scale from highly infeasible (scored as `-2`) to highly feasible (`+2`). This is a little different than the bots that we've talked about in class so far, which are usually instead of of the format "find me some interesting things on this topic." But you'll see that the output it produces is very similar --- it's a scientific statement, with confirmatory evidence, that needs to be checked.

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
4. ... Then the claim covers a bunch of stipulations about how to check interpretability --- test on 1,200 test cases, try to read off the internal state using linear decoders, it should be possible to recover the correct information even the final prediction fails, etc....

Read my simplified version a few times until you feel like you get it. If you think you don't get it (not familiar enough with models/authorization/etc.), ask an AI or an instructor for help. Then go back and read the initial claim a few times until, again, you feel like you get it. Here you'll almost certainly need an AI to clear up terminology and other confusing bits. Take your time (at least 10 mins.) --- you won't be able to do anything useful until you have mostly wrapped your head around what the agent was trying to prove.

Then, to check your understanding, write out what you think an AI agent might do to try to show whether this claim is true. There's no right answer at this point, just collect your thoughts. If you don't have ideas, work together with an AI to generate some: ✏️

# The assignment!

So... what did ClaimSpy actually find? It reported a "+1" which means (more or less) "I think this claim is probably true." It based this on a _lot_ of work.

The goal of this assignment, again, is to help you develop opinions about how we can represent agent science work to help people understand what they actually found. So, your goal is going to be to figure out whether _you_ think it's a "+1" based on looking at the huge trail of work that ClaimSpy left behind. And in the process, try out a bunch of different machinery for looking at the agent's work. You will try:

* looking at the raw outputs
* asking questions about the outputs with Q&A
* visualizing the activity trace
* creating a souped-up activity trace view with annotation and Q&A capabilities

Which do you think will be most helpful? Write it down your expectation here and come back later to see if you were right: ✏️

# Lesson 1. What can I learn from agents' raw outputs?

If you're trying to understand what an agent did, the most obvious think you can do is just look at the trace it left behind describing what it did! Some agents are talkative, others are less so... ClaimSpy was actually quite talkative and left a huge amount of data behind about the steps it followed. Some of it it actually tried to produce in human-readable form!

So your first lesson is to figure out what you can learn from the raw outputs. 

**Do** Spend 10 minutes learning as much as you can by reading the raw outputs alone. The raw outputs are in `data/claim515-results`. Honor system --- no AI use just yet! Just open the files in a plain old editor, use plain old text search capabilities and plain old scrolling.

Then, to the best of your ability, answer these questions.

What kinds of things did the agent do? ✏️
What evidence is it basing its "+1" off of? ✏️
How likely do _you_ think the claim is to be true (-2 = very unlikely, -1 = somewhat unlikely, 0 = neither likely nor unlikely, +1 = somewhat likely, +2 = very likely)? ✏️
What is _your_ confidence (from 0–100%)? ✏️ 
Why? ✏️
Was it possible for you to learn anything from the raw outputs? Explain. ✏️ 

# Lesson 2. What can I learn when I have access to AI Q&A?

If you're lucky, you should have learned that you can actually find out surprisingly much by just finding the right places in the logs---perhaps there are a lot of open questions, but you should have a rough sense of the kinds of things the agent did and why it reported what it does. But reading through the logs is harrowing for getting into the nitty-gritty of what the agent did. Let's step up the tools at our disposal to something that we always have when we have an agent --- Q&A.

**Do** Open an AI in a place that has access to the `data/claim515-results` directory. Now, try to answer the same questions _again_, but this time more accurately. This time, spend 30 minutes instead of 10 minutes---you'll probably find the Q&A tool to be more generous, so you it might be more sustainable to do a deeper dive.

What kinds of things did the agent do? ✏️
What evidence is it basing its "+1" off of? ✏️
How likely do _you_ think the claim is to be true (-2 = very unlikely, -1 = somewhat unlikely, 0 = neither likely nor unlikely, +1 = somewhat likely, +2 = very likely)? ✏️
What is _your_ confidence (from 0–100%)? ✏️ 
Why? ✏️
How full of a picture do you think you have of what the agent did? ✏️
What worked and didn't about using Q&A to explore agent activity? ✏️

# Lesson 3. What can I learn from a claim tree view?

You should now have a solid appreciation for Q&A as a tool for understanding the contents of agent traces---if your experience was like the instructors', you were able to cover a lot of ground and touch upon some of the minutiae that led the agent to output a `+1` rather than a `0` or `+2`. You may still also though have a sense that there are some aspects of the agent that you still don't understand very closely. You may also feel like it's hard to keep a global picture of what the agent did when all you have is a large number of AI answers to consult.

So we can pause and ask, why are we restricted to chat-based views of what the agent did? Are there alternative ways of showing the trace that give us the global picture? That show us work artifacts in a way that's easier to inspect?

If you were paying attention in class, you'll know that a number of people in the human-AI interaction community think "yes!" It has been repeatedly proposed that agent activity traces should be shown as graphs/trees with steps as nodes and various kinds of annotations calling attention to the various errors and decisions that come up. Let's see if these kinds of views do you any good.

🤖 Work with an agent to implement a tree view that shows the subclaims explored by ClaimSpy and whether ClaimSpy thought they were supported or not. Anything goes as long as there is some graphical representation of all of the subclaims the ClaimSpy explored (there should be 6). The instructors implemented their view with TypeScript, React, React-Flow (for creating graphs), and dagre (for laying out the graph).

Then, spend up to 10 minutes looking at the tree view that you made. Ask yourself...

Is there anything you learned from this tree view? ✏️
Is there anything you wish the tree view showed that it doesn't currently? ✏️
Do you think tree views are likely to be useful in reviewing agent work? Why or why not? ✏️

# Lesson 4. What can I learn if I have a more fully-featured evidence browser?

By now you have found out that a tree view of subclaims is... not much use. At least for a very basic claim tree like the one we're working with. All of the information you saw in the tree was probably already pretty easy to come by in the logs and through Q&A with the trace.

But the tree view was incredibly basic. And the interfaces we have covered in class have been far more elaborate, with graphs of decisions and evidence, custom visualizations, and embedded Q&A capability. Maybe these features could help? Let's put it to the test!

This next part is the beefiest part of the assignment. Spend 1 hour reviewing the trace with a custom trace viewer application you have built with the agent 🤖 Some of this time should be spent building the trace viewer --- by extending the claim tree you've already made --- but you want to spend a lot of time _trying to use_ the viewer, as you're trying to strike gold with a tool that legitimately speeds up your review.

Before you get to work, take a minute to answer the question:
What features do you think will help you review this agent trace? ✏️

Okay, now get to work!

<details>
<summary>If you _really_ want to spend all of your just reviewing the trace and you don't want to spend time building a trace viewer, you can use this prompt to create one --- it reflects the features the instructors put in place when doing this assignment. Though spoiler, it's not a perfect trace viewer --- you might actually do better with your own design.</summary>

```
Help me build an interactive trace viewer application for the output from ClaimSpy. I want it to have the following features:

- There should be an evidence graph. Feeding into the subclaims should be evidence nodes, for example, for literature and experiments.
- These nodes should be annotated with a summary of what evidence was found.
- I should be able to click on the nodes to open up information panels that give me full access to the evidence.
  - For papers from the literature, I should be able to read relevant excerpts. There should also be links to the original paper.
  - For experiments, I should be able to pull up the experiment plan, the code that was generated, and the output logs.
- I should be able to make notes on what I have seen. I should be able to select span of texts from pieces of the literature and from code files and leave anchored comments.
  - I should be able to access a list of these comments from anywhere in the application.
- I should be able to ask Claude follow-up questions about the evidence within the application. Please support this by routing questions from the application through to Claude on the command line with `claude -p`.
  - Put the call and relevant process/network code into one small, clear function.
  - Claude can be called with access to the folder of trace materials from ClaimSpy as the working directory. Use exactly these flags to enter a strict mode where Claude has very limited permissions: `claude -p --tools Read Grep Glob --permission-mode dontAsk --restricted --strict-mcp-config
   --output-format stream-json --verbose --include-partial-messages`
  - Do not use `--allowedTools Read`; rather, reads should only be allowed for the provided trace files
  - When Claude provides answers, it should provide links to pieces of evidence that I can click in the application to pull up the relevant pieces of evidence.
  - When I ask a question of Claude, I should be able to select bits of evidence (parts of experiment plans, code files, paper sources) and provide them as context to Claude.
```
</details>

After you have done a deep dive into the trace with your custom viewer, answer these questions:

Is there anything you learned from the evidence view that you didn't get from the other tools? ✏️
What would make your custom evidence view even more useful? ✏️
If you could have just one interface to the agent's work --- the raw outputs, basic AI Q&A, or your custom view, which would you pick? Why? ✏️

# (Optional) Lesson 5. How deeply can I understand this trace?

If you're still full of energy, spend more time trying to get to the bottom of what the agent did, again trying to answer the question of whether its "+1" is well-justified. You can use any tools now --- including AI Q&A, or further revisions to your own tool.

# Lesson 6. What is the right view of agent activity for _my_ data?

By now, you should have a sense that you can get surprisingly deep into an agent trace with the right AI support, but review still takes an incredible amount of effort. You probably weren't able to get to the bottom of the trace in the time that you had.

In this last section of the assignment, you'll try to get a sense of how you can set up tools to help you review science in _your_ domain. This exercise should be even more interesting than the last one, mainly because you should have more opinions --- opinions about what kinds of things you expect to see in your data and what constitutes a solid scientific result. I wager that you will probably be looking for things in agent traces on your own data that you didn't think of looking for in the ClaimSpy data.

First, get a trace of agentic scientific discovery activity on your data. Take the `minibacon` bot in the `minibacon` folder --- this is the simple scientific discovery agent that we developed in the prior assignments. Put a folder of some of your study data in the `data` directory. Then set up your connection to TrueFoundry...

```sh
# Find your API key by going to https://upenn-prod.truefoundry.cloud/llm-gateway/playground
# and then clicking on "Code Snippet" in the upper right and then copying the
# "API Key" that appears in the upper right corner of the side bar.
export TRUEFOUNDRY_API_KEY="<your-api-key>"
```

And then run the minibacon bot.

```sh
# --endpoint truefoundry              : run on Penn's TrueFoundry (we cover up to $100/mo in credits)
# --model azure-pennchat/GPT-5.4-Mini : your choice, though not a bad default
# --budget 5                          : limit the run to max $5 in tokens
# --explore                           : let it define its own research questions
uv run python minibacon.py --data [my-data-folder-name] --endpoint truefoundry --model azure-pennchat/GPT-5.4-Mini --budget 5 --explore 
```

Just a reminder that you can go [here](https://upenn-prod.truefoundry.cloud/llm-gateway/models) to find other models to call as the engine for minibacon. You can use higher-performance models (e.g., `azure-pennchat/GPT-5.4`) and they might produce more insightful results and cleaner scripts (I'm not 100% sure) though they will run through your monthly allowance more quickly. You can experiment with the `--budget` parameter if you want to run a few small experiments with different models and see how they do.

<details>
<summary>A reminder --- don't pass sensitive data into these models. See some tips here...</summary>

If you absolutely need to call endpoints that guarantee zero data retention (no retention of your submitted data on the servers), then you can call the OpenRouter endpoint. This will require you to pay for your own tokens, but it probably won't cost more than a few bucks for this assignment. The OpenRouter endpoint in `minibacon` enforces that any models you call are listed with a zero-data retention policy. Here is an example of a call involving the OpenRouter endpoint (don't forget to export your OpenRouter API key using `export OPENROUTER_API_KEY="<my-api-key>"` before running this).

```sh
uv run python minibacon.py --data [my-data-folder-name] --endpoint openrouter --model deepseek/deepseek-v4-pro-0813 --budget 5 --explore              
```
</details>

Before proceeding, take a look at the output of `minibacon`. What would want to see to have full confidence that the conclusions of minibacon were correct? Think about this and write out your thoughts ✏️

🤖 Now, work with an agent to make a viewer of the output from minibacon. Note --- you might want to change minibacon to output its results and findings differently! If it's not showing its work appropriately, work with it to do it better.

<details>
<summary>Having creative block? Here are some things you might try to incorporate into your viewer of agent output.</summary>

* plot out its work in a graph, where you show the decision points in analysis (which research questions are under consideration, which statistical methods are being considered, which follow-up analyses are being considered; and which are selected and why)
* add viewers for generated scripts
* better yet, add in debuggers for the generated scripts that let you step through them and check the data at each step!
* make the graph interactive --- allow a user to point to parts in the analysis process and ask that they're done differently. Regenerate bits of the graph as the analysis is redone.
* as we did with ClaimSpy, add features for note-taking in place and asking follow-questions with Claude that can point you to relevant bits of evidence

</details>

Stop once you've _fully understand_ the quality of the agent's work, or after you've sunk a considerable amount of time into it. Then, complete the following reflection:

**Next steps**:
- recommend you trying for a bit to make something functional!
- if you are having trouble --- you can use ours --- seebacon, an extended version of the model that just so happens to be... incredibly verbose!
- and then our viewer interface
- how close does this get you to understanding your data? may need to extend it with new libraries and approaches.

First, take screenshots of the tool you made for reviewing the trace. We want to see what you built! Place them in a folder called `screenshots`. Then:
What features in your trace viewer were most helpful for figuring out what the agent did? ✏️
Were there any features that were not very helpful? ✏️
How long did you spend reviewing the trace? ✏️
Imagine you were very practiced at using your interface. How quick do you think you could get in reviewing traces? What would the bottlenecks be? ✏️
Any other thoughts on what your dream interface would be for reviewing agent traces? ✏️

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