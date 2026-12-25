// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ArtistryHub Art Registry
/// @notice Permanent, tamper-proof record of who uploaded an artwork first
///         and who has owned it since.
/// @dev The platform's wallet (the contract admin) writes records for its users,
///      so artists and buyers don't need their own crypto wallet.
///      People are stored as hashed references (keccak256 of the platform user id),
///      so no names or emails ever go on the public blockchain.
contract ArtRegistry {
    struct Artwork {
        bytes32 artistRef;        // who created / first uploaded it
        bytes32 currentOwnerRef;  // who owns it now
        uint64 perceptualHash;    // 64-bit image fingerprint (average hash)
        uint64 registeredAt;      // block timestamp of registration
        uint32 artId;             // ArtistryHub database id
        uint32 saleCount;
        bool disputed;            // an authorship claim is under review
        bool revoked;             // proven stolen; record kept for transparency
        uint32 corrections;       // times the author was corrected after a dispute
        uint64 correctedAt;       // when the author was last corrected (0 = never)
    }

    struct Sale {
        bytes32 fromRef;
        bytes32 toRef;
        uint64 timestamp;
    }

    address public admin;

    // key = SHA-256 of the exact image file
    mapping(bytes32 => Artwork) private artworks;
    mapping(bytes32 => Sale[]) private sales;
    mapping(uint32 => bytes32) public latestHashForArt;
    uint256 public totalArtworks;

    event ArtworkRegistered(
        bytes32 indexed fileHash,
        uint32 indexed artId,
        bytes32 indexed artistRef,
        uint64 perceptualHash,
        uint64 timestamp
    );
    event ArtworkSold(
        bytes32 indexed fileHash,
        bytes32 indexed fromRef,
        bytes32 indexed toRef,
        uint64 timestamp
    );
    event DisputeFlagged(bytes32 indexed fileHash, bool disputed, uint64 timestamp);
    event ArtworkRevoked(bytes32 indexed fileHash, string reason, uint64 timestamp);
    event AuthorshipCorrected(
        bytes32 indexed fileHash,
        bytes32 indexed oldArtistRef,
        bytes32 indexed newArtistRef,
        uint64 timestamp
    );
    event AdminChanged(address indexed oldAdmin, address indexed newAdmin);

    error NotAdmin();
    error AlreadyRegistered(bytes32 fileHash, bytes32 artistRef, uint64 registeredAt);
    error NotRegistered(bytes32 fileHash);
    error InvalidInput();
    error ArtworkLocked(bytes32 fileHash);

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /// @notice Record an artwork the first time it is approved.
    /// @dev Reverts if this exact file was already registered, so the first
    ///      uploader always keeps the earliest timestamp.
    function registerArtwork(
        bytes32 fileHash,
        uint64 perceptualHash,
        uint32 artId,
        bytes32 artistRef
    ) external onlyAdmin {
        if (fileHash == bytes32(0) || artistRef == bytes32(0)) revert InvalidInput();
        Artwork storage existing = artworks[fileHash];
        if (existing.registeredAt != 0) {
            revert AlreadyRegistered(fileHash, existing.artistRef, existing.registeredAt);
        }

        uint64 nowTs = uint64(block.timestamp);
        artworks[fileHash] = Artwork({
            artistRef: artistRef,
            currentOwnerRef: artistRef,
            perceptualHash: perceptualHash,
            registeredAt: nowTs,
            artId: artId,
            saleCount: 0,
            disputed: false,
            revoked: false,
            corrections: 0,
            correctedAt: 0
        });
        latestHashForArt[artId] = fileHash;
        totalArtworks += 1;

        emit ArtworkRegistered(fileHash, artId, artistRef, perceptualHash, nowTs);
    }

    /// @notice Record a change of ownership when the artwork is sold.
    function recordSale(bytes32 fileHash, bytes32 buyerRef) external onlyAdmin {
        if (buyerRef == bytes32(0)) revert InvalidInput();
        Artwork storage art = artworks[fileHash];
        if (art.registeredAt == 0) revert NotRegistered(fileHash);
        if (art.disputed || art.revoked) revert ArtworkLocked(fileHash);

        uint64 nowTs = uint64(block.timestamp);
        sales[fileHash].push(Sale({fromRef: art.currentOwnerRef, toRef: buyerRef, timestamp: nowTs}));
        emit ArtworkSold(fileHash, art.currentOwnerRef, buyerRef, nowTs);

        art.currentOwnerRef = buyerRef;
        art.saleCount += 1;
    }

    /// @notice Mark (or clear) an open authorship dispute. Sales are blocked while disputed.
    function flagDisputed(bytes32 fileHash, bool disputed) external onlyAdmin {
        Artwork storage art = _existing(fileHash);
        art.disputed = disputed;
        emit DisputeFlagged(fileHash, disputed, uint64(block.timestamp));
    }

    /// @notice Mark an artwork as proven stolen. Nothing is deleted: the record and
    ///         its history stay public, now labelled as revoked.
    function revokeArtwork(bytes32 fileHash, string calldata reason) external onlyAdmin {
        Artwork storage art = _existing(fileHash);
        art.revoked = true;
        art.disputed = false;
        emit ArtworkRevoked(fileHash, reason, uint64(block.timestamp));
    }

    /// @notice Give authorship (and ownership) to the real artist after an upheld dispute.
    ///         The original registration time is kept; the correction is public via the event.
    function reassignAuthor(bytes32 fileHash, bytes32 newArtistRef) external onlyAdmin {
        if (newArtistRef == bytes32(0)) revert InvalidInput();
        Artwork storage art = _existing(fileHash);
        bytes32 oldRef = art.artistRef;
        art.artistRef = newArtistRef;
        art.currentOwnerRef = newArtistRef;
        art.revoked = false;
        art.disputed = false;
        art.corrections += 1;
        art.correctedAt = uint64(block.timestamp);
        emit AuthorshipCorrected(fileHash, oldRef, newArtistRef, uint64(block.timestamp));
    }

    function _existing(bytes32 fileHash) private view returns (Artwork storage art) {
        art = artworks[fileHash];
        if (art.registeredAt == 0) revert NotRegistered(fileHash);
    }

    /// @notice Look up an artwork by the SHA-256 of its file. Anyone can call this for free.
    function getArtwork(bytes32 fileHash) external view returns (bool exists, Artwork memory artwork) {
        artwork = artworks[fileHash];
        exists = artwork.registeredAt != 0;
    }

    /// @notice Full ownership history (provenance) of an artwork.
    function getSales(bytes32 fileHash) external view returns (Sale[] memory) {
        return sales[fileHash];
    }

    function changeAdmin(address newAdmin) external onlyAdmin {
        if (newAdmin == address(0)) revert InvalidInput();
        emit AdminChanged(admin, newAdmin);
        admin = newAdmin;
    }
}
