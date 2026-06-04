import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import Course from "../models/Course";
import SkillTest from "../models/SkillTest";
import SkillQuestion from "../models/SkillQuestion";

async function run() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI not found in environment");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  // Find any course
  const course = await Course.findOne();
  if (!course) {
    console.error("No course found in database to attach skill test to. Please create a course first.");
    process.exit(1);
  }

  console.log(`Found course: ${course.title} (${course._id})`);

  // Create Skill Test
  const testTitle = "React Fundamentals Test";
  let test = await SkillTest.findOne({ title: testTitle, course: course._id });
  
  if (!test) {
    test = await SkillTest.create({
      title: testTitle,
      description: "Test your React basics, hooks, state, and component life cycles.",
      course: course._id,
      status: "Active",
      duration: "45 minutes",
      passingScore: 70,
    });
    console.log(`Created Skill Test: ${test.title} (${test._id})`);
  } else {
    test.status = "Active";
    await test.save();
    console.log(`Skill Test already exists: ${test.title} (${test._id})`);
  }

  // Create questions
  const questionsCount = await SkillQuestion.countDocuments({ testId: test._id });
  if (questionsCount === 0) {
    await SkillQuestion.create([
      {
        testId: test._id,
        question: "Which hook is used to perform side effects in React?",
        options: {
          a: "useState",
          b: "useEffect",
          c: "useContext",
          d: "useReducer"
        },
        correctAnswer: "B"
      },
      {
        testId: test._id,
        question: "What is JSX?",
        options: {
          a: "A JavaScript syntax extension",
          b: "A style library",
          c: "A backend database",
          d: "A server routing engine"
        },
        correctAnswer: "A"
      },
      {
        testId: test._id,
        question: "How do you pass data from a parent to a child component in React?",
        options: {
          a: "Using state",
          b: "Using props",
          c: "Using local storage",
          d: "Using session storage"
        },
        correctAnswer: "B"
      }
    ]);
    console.log("Created 3 sample questions for the skill test.");
  } else {
    console.log("Questions already exist for this skill test.");
  }

  console.log("\n✔ Skill test seeding completed successfully.\n");
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
