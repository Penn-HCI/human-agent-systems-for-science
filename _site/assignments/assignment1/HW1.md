# Making a "safe" agent

**Author:** Xiaorui Liu

## Overview

In this homework, you will build some simple harnesses to call LLMs that will conduct "research" for you. These harnesses will showcase important considerations when designing and using agents for science, such as ensuring that sensitive data is not retained after an LLM call. After you build these harnesses, you will test out the agents' capabilities by asking them to answer a research question about data we provide as well as your own data.  

## Learning objectives

By the end of this assignment you will:

- Understand why and how to set up... 
  - A sandbox for an agent to conduct analysis in.
  - A call to a zero data retention LLM.
  - A call to a local LLM.
- Interact with an agent system to answer research questions to...
  - Understand how to get an agent system to replicate results found in a paper.
  - Reflect on the experience of using an agent system for your own data.
  - Understand the capabilities of agent systems.

## Setup

Make sure you can run your coding agent in this directory with permission to work on its own, without asking you to approve each step. 

## Files


| File                               | Contents                                                              |
| ---------------------------------- | --------------------------------------------------------------------- |
| `HW1.md`                           | The assignment. Notes and reflection go here, in the boxes marked ✏️. |
| `agent-1/`, `agent-2/`, `agent-3/` | Empty directories for the three harnesses you will build.             |
| `data/`    | A directory containing data used in Part 2.                           |




## AI use expectations

Each part says whether it is to be done by you alone or with your agent. Work marked ✋ is for you; work marked 🤖 is done with your agent. In particular, you should do the "outer loop" yourself: do not give this handout to an agent and ask it to lead you through the steps. 

## Part 1: Building "safe" agents

**Goal.** Build a set of three agents that integrate specific design choices to make them more "safe". 

All three agents should run through a command-line interface and take two arguments: the prompt for the agent to run on and the path(s) to input data. 

**AI use:** ✋ Do not use AI to fill out reflection questions or completely replace research activities; 🤖 Use AI to build the agents.

**Tasks.**

***Sandboxing an agent***

1. ✋ One basic design choice is requiring an agent to only operate in a sandbox. This will help safeguard against a variety of undesirable actions, such as altering/overwriting data, installing software, and overreaching into sensitive data. **XR: Add some links about why this is important**
2. 🤖 Have your coding agent create an agent that only performs analysis in a sandbox. It should meet the requirements in "Goal" as well. All code should be in `agent-1/`.
  **How did your agent construct the sandbox? What tool or service did it use?**
  > ✏️
3. 🤖 Have your coding agent try to break the sandbox.
  **Was the agent successful? If yes, what did your sandbox not account for? If no, report back the methods your agent attempted. Do you think it is missing any?**
  > ✏️

***Zero data retention***

1. ✋ Another choice is to be selective about what models you call. For example, some models are zero data retention (ZDR). That means they will not save prompts or responses, including possible sensitive user data. **XR: Add some links about why this is important**
2. 🤖 Research the ZDR models you have access to on OpenRouter/TrueFoundry. Have your coding agent create an agent that only calls a zero data retention model. It should meet the requirements in "Goal" as well. All code should be in `agent-2/`.
  **Which ZDR model did you choose? What do you think are the possible tradeoffs of using a ZDR?**
  > ✏️

***Using local models***

1. ✋ Finally, you might want to use a local model instead of calling some external API for upsides like: all calls are contained to your machine, there are no API fees, and model calls are reproducible. **XR: Add some links about why this is important**
2. 🤖 Use [https://ollama.com/](https://ollama.com/) to find a local model to download. Then, have your coding agent create an agent that calls this local model. It should meet the requirements in "Goal" as well. All code should be in `agent-3/`.
  **Which local model did you choose?**
  > ✏️



## Part 2: Reproducing findings from a paper

**Goal.** Use your agents to reproduce findings from a paper, [Evaluating Human-Language Model Interaction](https://arxiv.org/pdf/2212.09746#page=21.70). One of the research questions explored is "Do the results of first-person evaluations differ from those based on the metrics defined by third parties?" You will replicate findings from Section 3.5 that help answer this question. 

**AI use:** ✋ AI is not allowed for prompt engineering or writing up your findings; 🤖 Use AI to perform the analysis.

**Tasks.**

***Intro***

1. ✋ Lee et al. run a series of experiments to evaluate human-LM interaction. In Section 3.5, they look at differences between how users edit LM-generated summaries (a first-person evaluation) and external ratings of the original summaries (a third-party evalution). Skim the introduction and read Section 3.5 to familiarize yourself with what you will be replicating.
2. ✋ The data used for the analysis is found in `data/summarization/`. For this first experiment, write an open-ended prompt for an agent that: (1) Introduces the data and study context and (2) asks the agent to perform an open-ended analysis of the data trying to answer "Do the results of first-person evaluations differ from those based on the metrics defined by third parties?".
  **Write your prompt below.**
  > ✏️
3. 🤖 Call one of your "safe" agents with the prompt and the data.
4. ✋ Observe the output of the agent. Write some reflections on its quality. Here are some questions you might want to reflect on:
  - Is the output legible and coherent? What qualities do you like or dislike about it?
  - Is the analysis similar to those in the paper? 
  - Are you convinced by the findings?      
  - Do the methods align with the amount of rigour found in your community? 
   **Write your reflections below.**
    > ✏️

***Reproducing findings***

1. ✋ Now that you are familiar with the output of an agent for an open-ended prompt, we want you to write a prompt that successfully reproduces the findings. Specifically, your agent's output should meet all the criteria in this rubric (**XR: the some "file we provide"**), which encodes how Lee et al. present their findings.
2. 🤖 Call one of your "safe" agents with your prompt and the data. Iterate and improve both the agent harness and the prompt to get 100% on the rubric.
  **Write your final prompt below that meets the rubric's criteria.**
  > ✏️
3. ✋ Reflect on the changes you made to get the agent's output to match the findings in the paper. List the concrete changes that you think made the most difference in performance.
  **Write your reflections below.**
  > ✏️



## Part 3: Explore with your own data

**Goal.** Explore the strengths and weaknesses of how agents answer research questions about data you provide. This section is open-ended. 

**AI use:** ✋ AI should not come up with research questions; 🤖 Use AI to perform the analysis.

**Tasks.**

1. ✋ Find some data that you have. Make sure this is data you would be comfortable sharing with a model. Then, come up with a research question you would like answered.   
2. 🤖 Call one of your agents with your prompt and the data. 
3. ✋ Reflect on whether or not the outputs are useful. Feel free to explore further by refining your prompt, exploring other research questions, or adding additional data. What does the agent do well? What does it struggle with?
  **Write your reflections below.**
  > ✏️


## Part 4: Reflection

**Goal.** Record what you learned.

**AI use:** ✋ AI not allowed. This is about your experience. 

**Tasks.** Write a reflection that covers:

1. What aspects of agents you should be careful about when doing research. Are there considerations not covered by the three harnesses you built that are important? 
2. What was the process of getting an agent to provide a useful output? What do you think agents are good for and bad for?
3. Other high level takeaways.

**Reflections.**
> ✏️

---

Authorship: originally AI authored (Claude), adapted from Harry's
original handout (`../authoring/original-handout.pdf`); heavily edited
by Benjamin; heavily edited by Xiaorui. 