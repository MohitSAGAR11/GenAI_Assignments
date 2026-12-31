export const EXAMPLE_RUBRIC = {
  title: "Mini Project: Task Manager REST API",
  assignmentInstructions:
    "Build an Express REST API for tasks with create, list, update and delete endpoints. Validate input, return correct status codes, handle errors centrally and organise code into routes, controllers and models.",
  criteria: [
    { name: "Functionality", description: "All four CRUD endpoints work as described." },
    { name: "Validation", description: "Invalid input returns 400 with a clear message." },
    { name: "Error handling", description: "Central error handling; 404 for unknown records; 500 without leaking details." },
    { name: "Code organization", description: "Routes, controllers and models are separated." },
  ],
};
