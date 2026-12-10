"""Add raw_data column to findings

Revision ID: 7b1eeb4a91fb
Revises: 0f63fda2aaca
Create Date: 2026-10-08 10:31:19.744549

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7b1eeb4a91fb'
down_revision: Union[str, Sequence[str], None] = '0f63fda2aaca'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
