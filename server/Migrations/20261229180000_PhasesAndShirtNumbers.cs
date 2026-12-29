using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PlanCrick.Backend.Migrations
{
    /// <inheritdoc />
    public partial class PhasesAndShirtNumbers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>("ShirtNumber", "Players", "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<string>("Format", "FieldingPlans", "text", nullable: false, defaultValue: "T20");
            migrationBuilder.AddColumn<string>("BatterHand", "FieldingPlans", "text", nullable: false, defaultValue: "R");
            migrationBuilder.AddColumn<List<string>>("PhaseNotes", "FieldingPlans", "text[]", nullable: false, defaultValueSql: "'{}'");
            migrationBuilder.AddColumn<DateTime>("UpdatedAt", "FieldingPlans", "timestamp with time zone", nullable: false, defaultValueSql: "now()");
            migrationBuilder.AddColumn<int>("Phase", "PlayerPositions", "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<int>("Slot", "PlayerPositions", "integer", nullable: false, defaultValue: 0);
            migrationBuilder.AddColumn<string>("Role", "PlayerPositions", "text", nullable: false, defaultValue: "");

            // Old plans used pixels on an 800 x 800 canvas. New ones use metres from the middle of the pitch.
            migrationBuilder.Sql("""
                UPDATE "PlayerPositions" SET
                    "X" = GREATEST(-66, LEAST(66, ("X" - 400) * 0.18)),
                    "Y" = GREATEST(-66, LEAST(66, ("Y" - 400) * 0.18));
                UPDATE "Players" SET "Role" = 'Batter' WHERE "Role" = 'Batsman';
                DELETE FROM "PlayerPositions" WHERE "PlayerId" NOT IN (SELECT "Id" FROM "Players");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM "PlayerPositions" WHERE "Phase" > 0;
                UPDATE "PlayerPositions" SET "X" = "X" / 0.18 + 400, "Y" = "Y" / 0.18 + 400;
                UPDATE "Players" SET "Role" = 'Batsman' WHERE "Role" = 'Batter';
                """);
            migrationBuilder.DropColumn("ShirtNumber", "Players");
            migrationBuilder.DropColumn("Format", "FieldingPlans");
            migrationBuilder.DropColumn("BatterHand", "FieldingPlans");
            migrationBuilder.DropColumn("PhaseNotes", "FieldingPlans");
            migrationBuilder.DropColumn("UpdatedAt", "FieldingPlans");
            migrationBuilder.DropColumn("Phase", "PlayerPositions");
            migrationBuilder.DropColumn("Slot", "PlayerPositions");
            migrationBuilder.DropColumn("Role", "PlayerPositions");
        }
    }
}
