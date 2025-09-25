//jshint esversion:6

const express = require("express");
const bodyParser = require("body-parser");
const ejs = require("ejs");
const _ = require("lodash");
const mongoose = require("mongoose");

const homeStartingContent =
  "Lacus vel facilisis volutpat est velit egestas dui id ornare. Semper auctor neque vitae tempus quam. Sit amet cursus sit amet dictum sit amet justo. Viverra tellus in hac habitasse. Imperdiet proin fermentum leo vel orci porta. Donec ultrices tincidunt arcu non sodales neque sodales ut. Mattis molestie a iaculis at erat pellentesque adipiscing. Magnis dis parturient montes nascetur ridiculus mus mauris vitae ultricies. Adipiscing elit ut aliquam purus sit amet luctus venenatis lectus. Ultrices vitae auctor eu augue ut lectus arcu bibendum at. Odio euismod lacinia at quis risus sed vulputate odio ut. Cursus mattis molestie a iaculis at erat pellentesque adipiscing.";
const aboutContent =
  "Hac habitasse platea dictumst vestibulum rhoncus est pellentesque. Dictumst vestibulum rhoncus est pellentesque elit ullamcorper. Non diam phasellus vestibulum lorem sed. Platea dictumst quisque sagittis purus sit. Egestas sed sed risus pretium quam vulputate dignissim suspendisse. Mauris in aliquam sem fringilla. Semper risus in hendrerit gravida rutrum quisque non tellus orci. Amet massa vitae tortor condimentum lacinia quis vel eros. Enim ut tellus elementum sagittis vitae. Mauris ultrices eros in cursus turpis massa tincidunt dui.";
const contactContent =
  "Scelerisque eleifend donec pretium vulputate sapien. Rhoncus urna neque viverra justo nec ultrices. Arcu dui vivamus arcu felis bibendum. Consectetur adipiscing elit duis tristique. Risus viverra adipiscing at in tellus integer feugiat. Sapien nec sagittis aliquam malesuada bibendum arcu vitae. Consequat interdum varius sit amet mattis. Iaculis nunc sed augue lacus. Interdum posuere lorem ipsum dolor sit amet consectetur adipiscing elit. Pulvinar elementum integer enim neque. Ultrices gravida dictum fusce ut placerat orci nulla. Mauris in aliquam sem fringilla ut morbi tincidunt. Tortor posuere ac ut consequat semper viverra nam libero.";

const app = express();

app.set("view engine", "ejs");

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

//Simple in-memory posts array for development when MongoDB is not available
let posts = [];
let mongoConnected = false;

//Connecting to database
main().catch((err) => console.log(err));
async function main() {
  try {
    // Try connecting to local MongoDB first
    await mongoose.connect("mongodb+srv://admin:1234578@cluster0.mbvsdhq.mongodb.net/", {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected to local MongoDB successfully");
    mongoConnected = true;

    // Handle connection events
    mongoose.connection.on("disconnected", () => {
      console.log("MongoDB disconnected");
      mongoConnected = false;
    });

    mongoose.connection.on("reconnected", () => {
      console.log("MongoDB reconnected");
      mongoConnected = true;
    });
  } catch (error) {
    console.log(
      "Local MongoDB not available, using in-memory storage for development"
    );
    console.log("Error:", error.message);
    console.log(
      "To use persistent storage, install MongoDB: https://docs.mongodb.com/manual/installation/"
    );
    mongoConnected = false;
  }
}

//let posts = [];

//Creating Schema for the posts
const postSchema = new mongoose.Schema({
  title: String,
  content: String,
});

//Creating a mongoose model based on this Schema
const Post = mongoose.model("Post", postSchema);

app.get("/", function (req, res) {
  if (mongoConnected) {
    Post.find()
      .then((posts) => {
        res.render("home", {
          startingContent: homeStartingContent,
          posts: posts,
        });
      })
      .catch((err) => {
        console.error(err);
        res.render("home", {
          startingContent: homeStartingContent,
          posts: [],
        });
      });
  } else {
    // Use in-memory posts array
    res.render("home", {
      startingContent: homeStartingContent,
      posts: posts,
    });
  }
});

app.get("/about", function (req, res) {
  res.render("about", { aboutContent: aboutContent });
});

app.get("/contact", function (req, res) {
  res.render("contact", { contactContent: contactContent });
});

app.get("/compose", function (req, res) {
  res.render("compose");
});

//Saved the title and the post into our blogDB database
app.post("/compose", function (req, res) {
  if (mongoConnected) {
    const post = new Post({
      title: req.body.postTitle,
      content: req.body.postBody,
    });

    post
      .save()
      .then(() => {
        console.log("Post added to MongoDB.");
        res.redirect("/");
      })
      .catch((err) => {
        console.error(err);
        res.status(400).send("Unable to save post to database.");
      });
  } else {
    // Use in-memory storage
    const post = {
      _id: Date.now().toString(), // Simple ID generation
      title: req.body.postTitle,
      content: req.body.postBody,
    };
    posts.push(post);
    console.log("Post added to in-memory storage.");
    res.redirect("/");
  }
});

app.get("/posts/:postId", function (req, res) {
  const requestedPostId = req.params.postId;

  if (mongoConnected) {
    Post.findOne({ _id: requestedPostId })
      .then(function (post) {
        if (post) {
          res.render("post", {
            title: post.title,
            content: post.content,
            postId: post._id,
          });
        } else {
          res.status(404).send("Post not found");
        }
      })
      .catch(function (err) {
        console.log(err);
        res.status(404).send("Post not found");
      });
  } else {
    // Use in-memory storage
    const post = posts.find((p) => p._id === requestedPostId);
    if (post) {
      res.render("post", {
        title: post.title,
        content: post.content,
        postId: post._id,
      });
    } else {
      res.status(404).send("Post not found");
    }
  }
});

// Edit post routes
app.get("/posts/:postId/edit", function (req, res) {
  const requestedPostId = req.params.postId;

  if (mongoConnected) {
    Post.findOne({ _id: requestedPostId })
      .then(function (post) {
        if (post) {
          res.render("edit", {
            postId: post._id,
            title: post.title,
            content: post.content,
          });
        } else {
          res.status(404).send("Post not found");
        }
      })
      .catch(function (err) {
        console.log(err);
        res.status(404).send("Post not found");
      });
  } else {
    // Use in-memory storage
    const post = posts.find((p) => p._id === requestedPostId);
    if (post) {
      res.render("edit", {
        postId: post._id,
        title: post.title,
        content: post.content,
      });
    } else {
      res.status(404).send("Post not found");
    }
  }
});

app.post("/posts/:postId/edit", function (req, res) {
  const requestedPostId = req.params.postId;

  if (mongoConnected) {
    Post.findByIdAndUpdate(
      requestedPostId,
      {
        title: req.body.postTitle,
        content: req.body.postBody,
      },
      { new: true, runValidators: true }
    )
      .then(function (updatedPost) {
        if (updatedPost) {
          console.log("Post updated in MongoDB successfully:", {
            id: updatedPost._id,
            title: updatedPost.title,
            content: updatedPost.content.substring(0, 50) + "..."
          });
          res.redirect("/posts/" + requestedPostId);
        } else {
          console.log("Post not found for update:", requestedPostId);
          res.status(404).send("Post not found");
        }
      })
      .catch(function (err) {
        console.error("Error updating post in MongoDB:", err);
        res.status(400).send("Unable to update post in database: " + err.message);
      });
  } else {
    // Use in-memory storage
    const postIndex = posts.findIndex((p) => p._id === requestedPostId);
    if (postIndex !== -1) {
      posts[postIndex].title = req.body.postTitle;
      posts[postIndex].content = req.body.postBody;
      console.log("Post updated in in-memory storage.");
      res.redirect("/posts/" + requestedPostId);
    } else {
      res.status(404).send("Post not found");
    }
  }
});

// Delete post route
app.post("/posts/:postId/delete", function (req, res) {
  const requestedPostId = req.params.postId;

  if (mongoConnected) {
    Post.findByIdAndDelete(requestedPostId)
      .then(function (deletedPost) {
        if (deletedPost) {
          console.log("Post deleted from MongoDB successfully:", {
            id: deletedPost._id,
            title: deletedPost.title
          });
          res.redirect("/");
        } else {
          console.log("Post not found for deletion:", requestedPostId);
          res.status(404).send("Post not found");
        }
      })
      .catch(function (err) {
        console.error("Error deleting post from MongoDB:", err);
        res.status(400).send("Unable to delete post from database: " + err.message);
      });
  } else {
    // Use in-memory storage
    const postIndex = posts.findIndex((p) => p._id === requestedPostId);
    if (postIndex !== -1) {
      posts.splice(postIndex, 1);
      console.log("Post deleted from in-memory storage.");
      res.redirect("/");
    } else {
      res.status(404).send("Post not found");
    }
  }
});

// Debug route to check database content
app.get("/debug/posts", function (req, res) {
  if (mongoConnected) {
    Post.find()
      .then(function (posts) {
        res.json({
          message: "Current posts in MongoDB",
          count: posts.length,
          posts: posts
        });
      })
      .catch(function (err) {
        res.status(500).json({ error: err.message });
      });
  } else {
    res.json({
      message: "Using in-memory storage",
      count: posts.length,
      posts: posts
    });
  }
});

app.listen(3003, function () {
  console.log("Server started on port 3003");
});
