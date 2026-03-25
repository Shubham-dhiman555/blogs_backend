const db = require("../models");

const postblog = async (req, res) => {
  try {
    const { title, slug, content, categoryId, view } = req.body;
    const userId = req.user.id;
    const image = req.files.map(file => ({
      url: `${file.path}`
    }));
    const blog = await db.blog.create({ title, slug, content, image: image, userId, categoryId, view });
    return res.status(201).json(blog);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

const getAllblogs = async (req, res) => {
  try {
    const Blogs = await db.blog.findAll(
      {
        include: [
          db.User,      // associated User
          db.categories,  // associated Category (not categories)
          db.likes      // associated Like (not likes)
        ]
      }
    );
    if (Blogs.length == 0) {
      return res.status(404).json({ error: "No blog found" });
    }
    return res.status(200).json(Blogs);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

// const getblogById = async (req, res) => {
//   try {
//     const blog = await db.blog.findByPk(req.params.id);
//     // console.log(blog.view)
//     if (!blog) {
//       return res.status(404).json({ error: "blog not founded" });
//     }
//     const viewerId = req.user.id; // from token (if logged in)

//     // console.log(viewerId)
//     // console.log(blog.userId)
//     if (viewerId && viewerId !== blog.userId) {
//       blog.view += 1;
//       await blog.save();
//     }
//     return res.status(200).json(blog);
//   } catch (error) {
//     return res.status(500).json({ error: error.message });
//   }
// }

const getblogById = async (req, res) => {
  try {
    const blog = await db.blog.findByPk(req.params.id, {
      include: [
        // {
        //   model: db.User,
        //   attributes: ["id", "username"]
        // },
        {
          model: db.likes,
          attributes: ["id", "userId"]
        },
        {
                                             //  "parentId"
          model: db.comments,
          attributes: ["id", "content", "userId"],
          include: [
            {
              model: db.User,
              attributes: ["id", "username"]
            }
          ]
        }
      ]
    });

    

    if (!blog) {
      return res.status(404).json({ error: "blog not found" });
    }

    // const viewerId = req.user?.id;

    // if (viewerId && viewerId !== blog.userId) {
    //   blog.view += 1;
    //   await blog.save();
    // }

    // console.log(blog.likes.length)

    return res.status(200).json({
      // ...blog.toJSON(),
      blog,
      totalLikes: blog.likes.length
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};


const updateBlog = async (req, res) => {
  try {
    const { id } = req.params;

    const blog = await db.blog.findByPk(id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const { title, slug, content, userId, categoryId, view } = req.body;

    let images = db.blog.image || [];

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => file.filename);
      images = [...images, ...newImages];
    }

    await blog.update({
      title: title,
      slug: slug,
      content: content,
      userId: userId,
      categoryId: categoryId,
      view: view,
      image: images
    });

    res.status(200).json({
      message: "Blog updated successfully",
      data: blog
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

const deleteblog = async (req, res) => {
  try {
    const blog = await db.blog.findByPk(req.params.id);
    const comment = await db.comments.findOne({ where: { blogId: req.params.id } })
    // const userId=req.user.id;
    if (!blog) {
      return res.status(404).json({ error: "blog not found" });
    }
    await blog.destroy();
    await comment.destroy()

    return res.status(200).json({ message: "blog deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

// const getBlogLikes = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const existingBlog = await db.blog.findByPk(id);
//     if (!existingBlog) {
//       return res.status(404).json({
//         message: 'Blog not found'
//       });
//     }

//     const blogLikes = await db.likes.findAll({
//       where: { blogId: id },
//       include: [
//         {
//           model: db.User,
//           attributes: ['id', 'username', 'email']
//         }
//       ]
//     });
//     res.status(200).json({
//       message: 'Blog likes fetched successfully',
//       totalLikes: blogLikes.length,
//       data: blogLikes
//     });
//   } catch (error) {
//     res.status(500).json({
//       message: 'Server Error',
//       error: error.message
//     });
//   }
// };

const getBlogUser = async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await db.blog.findOne({
      where: { id },
      include: [
        {
          model: db.User,
          attributes: ['id', 'username', 'email']
        }
      ]
    });
    if (!blog) {
      return res.status(404).json({
        message: "Blog not found"
      });
    }
    res.status(200).json({
      user: blog.User
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};

const getBlogCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.blog.findOne({
      where: { id },
      include: [
        {
          model: db.categories,
          attributes: ['id', 'name'] // only what you need
        }
      ]
    });

    if (!result) {
      return res.status(404).json({
        message: "Blog not found"
      });
    }

    res.status(200).json({
      category: result.category
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message
    });
  }
};

const getblogcomments = async (req, res) => {
  try {
    const { id } = req.params;
    const existingBlog = await db.blog.findByPk(id);
    if (!existingBlog) {
      return res.status(404).json({
        message: 'Blog not found'
      });
    }

    const blogComments = await db.comments.findAll({
      where: { blogId: id },
      include: [
        {
          model: db.User,
          attributes: ['id', 'username', 'email']
        }
      ]
    });
    res.status(200).json({
      message: 'Blog comments fetched successfully',
      totalcomments: blogComments.length,
      data: blogComments
    });
  } catch (error) {
    res.status(500).json({
      message: 'Server Error',
      error: error.message
    });
  }
};




// const postcomments = async (req, res) => {
//   try {
//     const userId = req.user.id;
//     const blogId =  req.params.id;
//     const content = req.body;
//     console.log(content.data)

//     // console.log(userId,blogId)
//     const comment = await db.comments.create({ userId:userId, content:content, blogId:blogId, parentId: null });
//     console.log(comment)
//     return res.status(201).json(comment);
//   } catch (error) {
//     return res.status(500).json({ error: error.message });
//   }
// }

// , postcomments

module.exports = { postblog, getAllblogs, getblogById, updateBlog, deleteblog, getBlogUser, getBlogCategory, getblogcomments };