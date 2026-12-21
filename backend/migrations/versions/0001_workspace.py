"""Create the shared workspace schema."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "app_metadata",
        sa.Column("key", sa.String(), nullable=False),
        sa.Column("value", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("key"),
    )
    op.create_table(
        "organizations",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("website", sa.String(), nullable=True),
        sa.Column("industry", sa.String(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("updated_at", sa.String(), nullable=False),
        sa.Column(
            "created_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "updated_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "creator_label", sa.String(), server_default="Sample data", nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "contacts",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("email", sa.String(), nullable=True),
        sa.Column("phone", sa.String(), nullable=True),
        sa.Column("job_title", sa.String(), nullable=True),
        sa.Column("organization_id", sa.String(), nullable=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("updated_at", sa.String(), nullable=False),
        sa.Column(
            "created_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "updated_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "creator_label", sa.String(), server_default="Sample data", nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"],
            ["organizations.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "deals",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("organization_id", sa.String(), nullable=False),
        sa.Column("main_contact_id", sa.String(), nullable=False),
        sa.Column("value_cents", sa.BigInteger(), nullable=False),
        sa.Column("stage", sa.String(), nullable=False),
        sa.Column("probability", sa.Integer(), nullable=False),
        sa.Column("expected_close_date", sa.String(), nullable=False),
        sa.Column("actual_close_date", sa.String(), nullable=True),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("updated_at", sa.String(), nullable=False),
        sa.Column(
            "created_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "updated_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "creator_label", sa.String(), server_default="Sample data", nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["main_contact_id"],
            ["contacts.id"],
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"],
            ["organizations.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_deals_main_contact_id"), "deals", ["main_contact_id"], unique=False
    )
    op.create_index(
        op.f("ix_deals_organization_id"), "deals", ["organization_id"], unique=False
    )
    op.create_index(
        "ix_deals_stage_position", "deals", ["stage", "position"], unique=False
    )
    op.create_table(
        "activities",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("contact_id", sa.String(), nullable=True),
        sa.Column("deal_id", sa.String(), nullable=True),
        sa.Column("type", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("occurred_at", sa.String(), nullable=False),
        sa.Column("follow_up_date", sa.String(), nullable=True),
        sa.Column("completed_at", sa.String(), nullable=True),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("updated_at", sa.String(), nullable=False),
        sa.Column(
            "created_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "updated_by", sa.String(), server_default="sample-data", nullable=False
        ),
        sa.Column(
            "creator_label", sa.String(), server_default="Sample data", nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["contact_id"],
            ["contacts.id"],
        ),
        sa.ForeignKeyConstraint(["deal_id"], ["deals.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_activities_contact_id"), "activities", ["contact_id"], unique=False
    )
    op.create_index(
        op.f("ix_activities_deal_id"), "activities", ["deal_id"], unique=False
    )
    op.create_table(
        "stage_events",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("deal_id", sa.String(), nullable=False),
        sa.Column("from_stage", sa.String(), nullable=False),
        sa.Column("to_stage", sa.String(), nullable=False),
        sa.Column("occurred_at", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(["deal_id"], ["deals.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_stage_events_deal_id"), "stage_events", ["deal_id"], unique=False
    )
    op.execute("INSERT INTO app_metadata (key, value) VALUES ('revision', 0)")
    if op.get_bind().dialect.name == "postgresql":
        # The browser accesses these tables only through the authenticated FastAPI API.
        for table in (
            "app_metadata",
            "organizations",
            "contacts",
            "deals",
            "activities",
            "stage_events",
            "alembic_version",
        ):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade():
    op.drop_index(op.f("ix_stage_events_deal_id"), table_name="stage_events")
    op.drop_table("stage_events")
    op.drop_index(op.f("ix_activities_deal_id"), table_name="activities")
    op.drop_index(op.f("ix_activities_contact_id"), table_name="activities")
    op.drop_table("activities")
    op.drop_index("ix_deals_stage_position", table_name="deals")
    op.drop_index(op.f("ix_deals_organization_id"), table_name="deals")
    op.drop_index(op.f("ix_deals_main_contact_id"), table_name="deals")
    op.drop_table("deals")
    op.drop_table("contacts")
    op.drop_table("organizations")
    op.drop_table("app_metadata")
