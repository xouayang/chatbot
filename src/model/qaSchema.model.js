import { DataTypes } from "sequelize";
import db_connect from "../config/db.js";

const usersScheme = db_connect.define(
  "QA",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
      unique: true,
    },
    question: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    answer: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    embedding: {
      type: DataTypes.JSON,
      allowNull: false,
    },
  },
  { timestamps: true }
);
export default usersScheme;
